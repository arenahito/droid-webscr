import { describe, expect, it } from "vitest";
import {
  createFrameHeader,
  encodeFrame,
  FRAME_HEADER_LENGTH,
  MessageType,
  StreamId,
} from "@droid-webscr/protocol";
import { FrameAssembler, readFrames } from "./stream.js";

describe("transport frame assembly", () => {
  it("keeps frames in order across reused chunks containing complete and partial frames", () => {
    const assembler = new FrameAssembler();
    const header = createFrameHeader({ type: MessageType.VideoFrame });
    const payloads = [3, 4, 5].map((value) => new Uint8Array([1, 2, value]));
    const frameLength = FRAME_HEADER_LENGTH + 3;
    const batch = new Uint8Array(frameLength * payloads.length);
    for (const [index, payload] of payloads.entries()) {
      batch.set(encodeFrame({ header, payload }), index * frameLength);
    }

    const first = assembler.push(batch.subarray(0, -1));
    expect(assembler.bufferedBytes).toBe(frameLength - 1);
    batch.fill(0, 0, -1);
    const last = assembler.push(batch.subarray(-1));
    batch.fill(0);

    expect(first.map((frame) => frame.payload)).toEqual(payloads.slice(0, 2));
    expect(last.map((frame) => frame.payload)).toEqual(payloads.slice(2));
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("handles many small fragments and a trailing partial header at the buffer limit", () => {
    const payload = Uint8Array.from({ length: 8192 }, (_, index) => index % 251);
    const encoded = encodeFrame({
      header: createFrameHeader({ type: MessageType.VideoFrame }),
      payload,
    });
    const assembler = new FrameAssembler({ maxBufferedBytes: encoded.length + 7 });
    const chunk = new Uint8Array(17);
    let offset = 0;
    while (offset + chunk.length < encoded.length) {
      chunk.set(encoded.subarray(offset, offset + chunk.length));
      expect(assembler.push(chunk)).toEqual([]);
      offset += chunk.length;
    }
    const tail = new Uint8Array(encoded.length - offset + 7);
    tail.set(encoded.subarray(offset));
    tail.set(encoded.subarray(0, 7), encoded.length - offset);
    const [first] = assembler.push(tail);
    expect(assembler.bufferedBytes).toBe(7);
    encoded[encoded.length - 1] = 255;
    const [next] = assembler.push(encoded.subarray(7));

    expect(first?.payload).toEqual(payload);
    expect(next?.payload.at(-1)).toBe(255);
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("assembles complete protocol frames from partial chunks", () => {
    const encoded = encodeFrame({
      header: createFrameHeader({
        sequence: 7n,
        streamId: StreamId.Video,
        timestampUs: 99n,
        type: MessageType.VideoFrame,
      }),
      payload: new Uint8Array([1, 2, 3, 4]),
    });
    const assembler = new FrameAssembler();

    expect(assembler.push(encoded.slice(0, 5))).toEqual([]);
    expect(assembler.push(encoded.slice(5, 40))).toEqual([]);
    const frames = assembler.push(encoded.slice(40));

    expect(frames).toHaveLength(1);
    expect(frames[0]?.header.sequence).toBe(7n);
    expect([...(frames[0]?.payload ?? [])]).toEqual([1, 2, 3, 4]);
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("rejects buffered data growth beyond the configured limit", () => {
    const assembler = new FrameAssembler({ maxBufferedBytes: 3 });

    expect(() => assembler.push(new Uint8Array([1, 2, 3, 4]))).toThrow("Transport buffer exceeded");
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("rejects declared frame length growth before waiting for more payload", () => {
    const encoded = encodeFrame({
      header: createFrameHeader({ type: MessageType.VideoFrame }),
      payload: new Uint8Array([1, 2, 3, 4]),
    });
    const assembler = new FrameAssembler({ maxBufferedBytes: encoded.byteLength - 1 });

    expect(() => assembler.push(encoded.slice(0, 40))).toThrow("Transport buffer exceeded");
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("resets buffered data when a complete frame decodes as invalid", () => {
    const encoded = encodeFrame({
      header: createFrameHeader({ type: MessageType.SessionHello }),
      payload: new Uint8Array(),
    });
    encoded[3] = 0;
    const assembler = new FrameAssembler();

    expect(() => assembler.push(encoded)).toThrow("Frame magic does not match");
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("passes payload limits to the protocol decoder", () => {
    const encoded = encodeFrame({
      header: createFrameHeader({ type: MessageType.VideoFrame }),
      payload: new Uint8Array([1]),
    });
    const assembler = new FrameAssembler({ maxPayloadLength: 0 });

    expect(() => assembler.push(encoded)).toThrow("Payload length 1 exceeds limit 0");
    expect(assembler.bufferedBytes).toBe(0);
  });

  it("cleans up on disconnect after yielding assembled frames", async () => {
    const encoded = encodeFrame({
      header: createFrameHeader({ type: MessageType.SessionHello }),
      payload: new Uint8Array(),
    });
    const cleanupCalls: string[] = [];

    async function* chunks() {
      yield encoded.slice(0, 12);
      yield encoded.slice(12);
    }

    const frames = [];
    for await (const frame of readFrames(chunks(), {
      onDisconnect: () => {
        cleanupCalls.push("closed");
      },
    })) {
      frames.push(frame);
    }

    expect(frames).toHaveLength(1);
    expect(cleanupCalls).toEqual(["closed"]);
  });
});
