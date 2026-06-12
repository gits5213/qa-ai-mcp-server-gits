import { env } from "../config/env.js";
import { maskSensitive } from "./maskUtils.js";

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

function shouldLog(level: LogLevel): boolean {
  return LEVEL_ORDER[level] >= LEVEL_ORDER[env.logLevel];
}

function formatMessage(level: LogLevel, message: string, meta?: unknown): string {
  const timestamp = new Date().toISOString();
  const base = `[${timestamp}] [${level.toUpperCase()}] ${maskSensitive(message)}`;
  if (meta === undefined) return base;
  const serialized =
    typeof meta === "string"
      ? maskSensitive(meta)
      : maskSensitive(JSON.stringify(meta, null, 2));
  return `${base}\n${serialized}`;
}

export const logger = {
  debug(message: string, meta?: unknown): void {
    if (shouldLog("debug")) console.error(formatMessage("debug", message, meta));
  },
  info(message: string, meta?: unknown): void {
    if (shouldLog("info")) console.error(formatMessage("info", message, meta));
  },
  warn(message: string, meta?: unknown): void {
    if (shouldLog("warn")) console.error(formatMessage("warn", message, meta));
  },
  error(message: string, meta?: unknown): void {
    if (shouldLog("error")) console.error(formatMessage("error", message, meta));
  },
};
