import path from "node:path";
import os from "node:os";

export interface GatewayConfig {
  host: string;
  port: number;
  token?: string;
  defaultModel: string;
  agentsConfigPath: string;
  sessionsDir: string;
  notesEnabled: boolean;
  notesPollIntervalMs: number;
  geminiUrl: string;
  geminiTimeoutMs: number;
  geminiProfileDir?: string;
  kindleSettleDelaySeconds: number;
}

function parseNumber(rawValue: string | undefined, fallback: number): number {
  const parsed = Number(rawValue ?? fallback);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function resolvePath(rawValue: string | undefined, fallback: string): string {
  const value = rawValue ?? fallback;
  const expanded = value.startsWith("~") ? path.join(os.homedir(), value.slice(1)) : value;
  return path.resolve(process.cwd(), expanded);
}

function parseFloatNumber(rawValue: string | undefined, fallback: number): number {
  const parsed = Number.parseFloat(rawValue ?? String(fallback));
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

export function readGatewayConfig(): GatewayConfig {
  return {
    host: process.env.LIUCLAW_GATEWAY_HOST ?? "127.0.0.1",
    port: parseNumber(process.env.LIUCLAW_GATEWAY_PORT, 18789),
    token: process.env.LIUCLAW_GATEWAY_TOKEN,
    defaultModel: process.env.LIUCLAW_DEFAULT_MODEL ?? "claude-sonnet-4",
    agentsConfigPath: resolvePath(process.env.LIUCLAW_AGENTS_CONFIG, "config/agents.json"),
    sessionsDir: resolvePath(process.env.LIUCLAW_SESSIONS_DIR, "data/sessions"),
    notesEnabled: (process.env.LIUCLAW_NOTES_ENABLED ?? "true") !== "false",
    notesPollIntervalMs: parseNumber(process.env.LIUCLAW_NOTES_POLL_INTERVAL_MS, 5000),
    geminiUrl: process.env.LIUCLAW_GEMINI_URL ?? "https://gemini.google.com/app",
    geminiTimeoutMs: parseNumber(process.env.LIUCLAW_GEMINI_TIMEOUT_MS, 120000),
    geminiProfileDir: process.env.LIUCLAW_GEMINI_PROFILE_DIR
      ? resolvePath(process.env.LIUCLAW_GEMINI_PROFILE_DIR, ".")
      : undefined,
    kindleSettleDelaySeconds: parseFloatNumber(
      process.env.LIUCLAW_KINDLE_SETTLE_DELAY_SECONDS,
      0.8
    )
  };
}
