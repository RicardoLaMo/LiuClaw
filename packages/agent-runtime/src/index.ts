import { AgentTurnInput, AgentTurnResult, createRunId } from "@liuclaw/core";

export interface AgentRuntimeOptions {
  defaultModel: string;
}

export class AgentRuntime {
  private readonly defaultModel: string;

  public constructor(options: AgentRuntimeOptions) {
    this.defaultModel = options.defaultModel;
  }

  public async runTurn(input: AgentTurnInput): Promise<AgentTurnResult> {
    // Placeholder response while model adapters are introduced in phase 2.
    const output = `LiuClaw(${input.agentId}): ${input.prompt}`;

    return {
      runId: createRunId(),
      agentId: input.agentId,
      output,
      model: this.defaultModel,
      createdAt: new Date().toISOString()
    };
  }
}
