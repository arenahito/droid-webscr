import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SystemAdbProvider } from "./system-adb-provider.js";

const spawnMock = vi.hoisted(() => vi.fn());

vi.mock("node:child_process", () => ({ spawn: spawnMock }));

type AdbChildProcess = EventEmitter & {
  readonly stderr: Readable;
  readonly stdout: Readable;
  kill(): boolean;
};

describe("SystemAdbProvider process handling", () => {
  beforeEach(() => {
    spawnMock.mockReset();
  });

  it("drains stderr while waiting for stdout to finish", async () => {
    const stdout = new Readable({ read() {} });
    let child: AdbChildProcess;
    let started = false;
    const stderr = new Readable({
      read() {
        if (started) {
          return;
        }
        started = true;
        this.push(Buffer.alloc(1024 * 1024, "x"));
        this.push(null);
        stdout.push("List of devices attached\n");
        stdout.push(null);
        setImmediate(() => child.emit("close", 0));
      },
    });
    spawnMock.mockImplementation(() => {
      child = createChild(stdout, stderr);
      return child;
    });
    const provider = new SystemAdbProvider("adb");

    await expect(provider.listDevices()).resolves.toEqual([]);
  }, 1_000);

  it("decodes multibyte stdout characters split across chunks", async () => {
    const chunks = splitInsideCharacter(
      "List of devices attached\nserial-1 device model:端末\n",
      "端",
    );
    spawnMock.mockImplementation(() => createCompletedChild(chunks));
    const provider = new SystemAdbProvider("adb");

    await expect(provider.listDevices()).resolves.toMatchObject([{ model: "端末" }]);
  });

  it.each([
    ["1797091200.123456789", "1797091200.123456789"],
    ["1797091200.N", "1797091201.000"],
    ["1797091200.%N", "1797091201.000"],
  ])(
    "starts logcat without reading history after a single clock read of %s",
    async (timestamp, startTime) => {
      spawnMock
        .mockImplementationOnce(() => createCompletedChild([Buffer.from(`${timestamp}\r\n`)]))
        .mockImplementationOnce(() => createCompletedChild([]));
      const provider = new SystemAdbProvider("adb");

      const tail = await provider.tailDeviceLogs("serial-1");
      await tail.close();

      expect(spawnMock).toHaveBeenCalledTimes(2);
      expect(spawnMock.mock.calls[0]?.[1]).toEqual(["-s", "serial-1", "shell", "date", "+%s.%N"]);
      expect(spawnMock.mock.calls[1]?.[1]).toEqual([
        "-s",
        "serial-1",
        "logcat",
        "-v",
        "threadtime",
        "-T",
        startTime,
      ]);
    },
  );

  it.each(["", "invalid", "1797091200"])("rejects invalid logcat start time %j", async (time) => {
    spawnMock.mockImplementation(() => createCompletedChild([Buffer.from(time)]));
    const provider = new SystemAdbProvider("adb");

    await expect(provider.tailDeviceLogs("serial-1")).rejects.toThrow(
      "Failed to read device logcat start time.",
    );
    expect(spawnMock).toHaveBeenCalledTimes(1);
  });

  it("decodes multibyte log lines split across chunks", async () => {
    const logLine = "09-11 22:00:01.000  123  456 I Demo: 接続完了";
    spawnMock
      .mockImplementationOnce(() => createCompletedChild([Buffer.from("1797091200.000000000\n")]))
      .mockImplementationOnce(() =>
        createCompletedChild(splitInsideCharacter(`${logLine}\n`, "接")),
      );
    const provider = new SystemAdbProvider("adb");

    const tail = await provider.tailDeviceLogs("serial-1");

    await expect(readAll(tail.lines)).resolves.toEqual([logLine]);
    await tail.close();
  });
});

function createCompletedChild(stdoutChunks: readonly Buffer[]): AdbChildProcess {
  const child = createChild(Readable.from(stdoutChunks), Readable.from([]));
  setImmediate(() => child.emit("close", 0));
  return child;
}

function createChild(stdout: Readable, stderr: Readable): AdbChildProcess {
  return Object.assign(new EventEmitter(), {
    kill: () => true,
    stderr,
    stdout,
  }) as AdbChildProcess;
}

function splitInsideCharacter(value: string, character: string): readonly Buffer[] {
  const bytes = Buffer.from(value);
  const characterStart = bytes.indexOf(Buffer.from(character));
  if (characterStart < 0) {
    throw new Error(`Character not found: ${character}`);
  }
  const splitAt = characterStart + 1;
  return [bytes.subarray(0, splitAt), bytes.subarray(splitAt)];
}

async function readAll(lines: AsyncIterable<string>): Promise<readonly string[]> {
  const values: string[] = [];
  for await (const line of lines) {
    values.push(line);
  }
  return values;
}
