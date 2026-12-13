type NormalizedLogLevel = "debug" | "error" | "info" | "verbose" | "warn";
export type LogLevel = "all" | Exclude<NormalizedLogLevel, "verbose">;

export const MAX_LOG_LINES = 5000;

export interface LogEntry {
  readonly id: number;
  readonly value: string;
  readonly parsed: ReturnType<typeof parseLogLine>;
}

export function appendLogs(
  logs: readonly LogEntry[],
  entries: readonly string[],
): readonly LogEntry[] {
  if (entries.length === 0) return logs;
  let id = logs.at(-1)?.id ?? 0;
  const next = logs.slice(Math.max(0, logs.length + entries.length - MAX_LOG_LINES));
  for (let i = Math.max(0, entries.length - MAX_LOG_LINES); i < entries.length; i++) {
    const value = entries[i]!;
    next.push({ id: ++id, value, parsed: parseLogLine(value) });
  }
  return next;
}

function parseLogLine(value: string):
  | {
      readonly area: string;
      readonly label: string;
      readonly level: NormalizedLogLevel;
      readonly message: string;
      readonly time: string;
    }
  | undefined {
  const logcatMatch =
    /^(?<time>\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}(?:\.\d{3})?)\s+\d+\s+\d+\s+(?<label>[VDIWEFA])\s+(?<area>[^:]+):\s*(?<message>.*)$/.exec(
      value,
    );
  const logcatGroups = logcatMatch?.groups;
  if (logcatGroups) {
    const { area, label, message, time } = logcatGroups;
    /* v8 ignore next -- the regex only captures labels understood by normalizeLogcatLevel. */
    const level = label ? normalizeLogcatLevel(label) : undefined;
    /* v8 ignore next -- named captures are present when the logcat regex matches. */
    if (area && label && level && message !== undefined && time) {
      return { area: area.trim(), label, level, message, time };
    }
  }

  const appStyleMatch =
    /^(?<time>\d{2}:\d{2}:\d{2}(?:\.\d{3})?)\s+(?<level>DEBUG|ERROR|INFO|WARN)\s+(?<rest>.*)$/.exec(
      value,
    );
  const groups = appStyleMatch?.groups;
  if (!groups) {
    return undefined;
  }
  const { level, rest: rawRest, time } = groups;
  if (
    !time ||
    !rawRest ||
    (level !== "DEBUG" && level !== "ERROR" && level !== "INFO" && level !== "WARN")
  ) {
    return undefined;
  }
  const rest = rawRest.trimStart();
  const [area = "", ...messageParts] = rest.split(/\s+/);
  return {
    area,
    label: level,
    level: normalizeAppLogLevel(level),
    message: messageParts.join(" "),
    time,
  };
}

function normalizeLogcatLevel(label: string): NormalizedLogLevel | undefined {
  if (label === "V") {
    return "verbose";
  }
  if (label === "D") {
    return "debug";
  }
  if (label === "I") {
    return "info";
  }
  if (label === "W") {
    return "warn";
  }
  /* v8 ignore next -- E/F/A share the same severity branch. */
  if (label === "E" || label === "F" || label === "A") {
    return "error";
  }
  /* v8 ignore next -- parseLogLine only calls this after a regex that restricts labels. */
  return undefined;
}

function normalizeAppLogLevel(level: "DEBUG" | "ERROR" | "INFO" | "WARN"): NormalizedLogLevel {
  if (level === "DEBUG") {
    return "debug";
  }
  if (level === "ERROR") {
    return "error";
  }
  if (level === "WARN") {
    return "warn";
  }
  return "info";
}

export function isVisibleLogLine({ parsed }: LogEntry, level: LogLevel): boolean {
  if (level === "all") {
    return true;
  }
  return parsed ? logLevelRank(parsed.level) >= logLevelRank(level) : false;
}

function logLevelRank(level: NormalizedLogLevel): number {
  if (level === "verbose") {
    return 0;
  }
  if (level === "debug") {
    return 1;
  }
  if (level === "info") {
    return 2;
  }
  if (level === "warn") {
    return 3;
  }
  return 4;
}
