import { describe, expect, it } from "vitest";
import { appendLogs } from "./log-drawer-state.js";

describe("log drawer state", () => {
  it("retains parsed rows and distinguishes repeated lines when the buffer rolls over", () => {
    const existing = appendLogs([], Array<string>(5000).fill("10:42:10 INFO app repeated"));
    const next = appendLogs(existing, ["10:42:10 INFO app repeated"]);
    expect(next).toHaveLength(5000);
    expect(next[0]).toBe(existing[1]);
    expect(next[0]?.parsed?.message).toBe("repeated");
    expect(new Set(next.map((row) => row.id)).size).toBe(5000);
  });

  it("batches log append trimming in one pass", () => {
    const lines = Array.from({ length: 5001 }, (_, index) => `line ${index}`);
    const nextLogs = appendLogs(appendLogs([], ["older"]), lines);

    expect(nextLogs).toHaveLength(5000);
    expect(nextLogs[0]?.value).toBe("line 1");
    expect(nextLogs.at(-1)?.value).toBe("line 5000");
  });

  it("keeps the same log list when appending no entries", () => {
    const logs = appendLogs([], ["line 1"]);

    expect(appendLogs(logs, [])).toBe(logs);
  });
});
