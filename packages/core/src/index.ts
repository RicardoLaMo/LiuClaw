import { randomUUID } from "node:crypto";

export interface AgentTurnInput {
  agentId: string;
  prompt: string;
  sessionId?: string;
}

export interface AgentTurnResult {
  runId: string;
  agentId: string;
  output: string;
  model: string;
  createdAt: string;
}

export interface GatewayHealth {
  status: "ok";
  service: "liuclaw-gateway";
  version: string;
  uptimeSeconds: number;
}

export function createRunId(prefix = "run"): string {
  return `${prefix}_${randomUUID()}`;
}
