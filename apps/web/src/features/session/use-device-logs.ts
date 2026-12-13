import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentClient } from "./agent-client.js";
import { appendLogs, LogEntry, MAX_LOG_LINES } from "./log-drawer-state.js";

const flushIntervalMs = 500;

export function useDeviceLogs(
  client: AgentClient,
  serial: string | undefined,
  notify: (message: string) => void,
) {
  const [logs, setLogs] = useState<readonly LogEntry[]>([]);
  const [status, setStatus] = useState<"idle" | "running" | "error">("idle");
  const enabled = status === "running";
  const pending = useRef<string[]>([]);
  const timer = useRef<number | undefined>(undefined);

  const takePending = useCallback(() => {
    window.clearTimeout(timer.current);
    timer.current = undefined;
    const entries = pending.current;
    pending.current = [];
    return entries;
  }, []);

  const clear = useCallback(() => {
    takePending();
    setLogs([]);
  }, [takePending]);

  const flush = useCallback(() => {
    const entries = takePending();
    if (entries.length) setLogs((current) => appendLogs(current, entries));
  }, [takePending]);

  useEffect(() => {
    clear();
    setStatus((current) => (serial && current === "running" ? "running" : "idle"));
  }, [clear, serial]);

  useEffect(() => {
    if (!serial || !enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    const onLine = (line: string) => {
      if (signal.aborted) return;
      pending.current.push(line);
      if (pending.current.length >= 2 * MAX_LOG_LINES) {
        pending.current = pending.current.slice(-MAX_LOG_LINES);
      }
      timer.current ??= window.setTimeout(flush, flushIntervalMs);
    };
    const tail = async () => {
      try {
        if (!client.tailDeviceLogs) throw new Error("Device log tail is unavailable");
        await client.tailDeviceLogs(serial, { onLine, signal });
        if (signal.aborted) return;
        flush();
        setStatus("idle");
      } catch (error) {
        if (signal.aborted) return;
        flush();
        setStatus("error");
        notify(error instanceof Error ? error.message : "Device log tail failed");
      }
    };
    void tail();
    return () => {
      controller.abort();
      takePending();
    };
  }, [client, enabled, flush, notify, serial, takePending]);

  const toggle = () => {
    if (enabled) {
      flush();
      setStatus("idle");
    } else {
      clear();
      setStatus("running");
    }
  };

  const emptyMessage = !serial
    ? "Select a device to view logs"
    : status === "error"
      ? "Device log tail unavailable"
      : enabled
        ? "Waiting for device logs"
        : "Start log collection to view device logs";

  return { clear, emptyMessage, enabled, logs, toggle };
}
