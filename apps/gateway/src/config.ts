import path from "node:path";

export interface GatewayConfig {
  host: string;
  port: number;
  token?: string;
  defaultModel: string;
  agentsConfigPath: string;
  sessionsDir: string;
  notesEnabled: boolean;
  notesPollIntervalMs: number;
}

function parseNumber(rawValue: string | undefined, fallback: number): number {
  const parsed = Number(rawValue ?? fallback);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function resolvePath(rawValue: string | undefined, fallback: string): string {
  return path.resolve(process.cwd(), rawValue ?? fallback);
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
    notesPollIntervalMs: parseNumber(process.env.LIUCLAW_NOTES_POLL_INTERVAL_MS, 5000)
  };
}
