import { AgentRuntime } from "@liuclaw/agent-runtime";
import { AgentTurnResult } from "@liuclaw/core";
import { AgentDefinition, AgentRegistry } from "./agent-registry.js";

interface RunTurnInput {
  agentId: string;
  prompt: string;
  sessionId?: string;
}

export class AgentRuntimeManager {
  private readonly runtimes = new Map<string, AgentRuntime>();

  public constructor(private readonly registry: AgentRegistry) {}

  public listAgents(): AgentDefinition[] {
    return this.registry.list();
  }

  public hasAgent(agentId: string): boolean {
    return Boolean(this.registry.get(agentId));
  }

  public async runTurn(input: RunTurnInput): Promise<AgentTurnResult> {
    const runtime = this.getRuntimeOrThrow(input.agentId);
    return runtime.runTurn({
      agentId: input.agentId,
      prompt: input.prompt,
      sessionId: input.sessionId
    });
  }

  private getRuntimeOrThrow(agentId: string): AgentRuntime {
    const existing = this.runtimes.get(agentId);
    if (existing) {
      return existing;
    }

    const agent = this.registry.get(agentId);
    if (!agent) {
      throw new Error(`Unknown agent: ${agentId}`);
    }

    const runtime = new AgentRuntime({
      defaultModel: agent.model
    });

    this.runtimes.set(agentId, runtime);
    return runtime;
  }
}
