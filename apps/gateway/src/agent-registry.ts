import { access, readFile } from "node:fs/promises";
import path from "node:path";

export interface AgentNotesConfig {
  inboxFolder: string;
  outboxFolder: string;
}

export interface AgentDefinition {
  agentId: string;
  model: string;
  workspacePath: string;
  notes: AgentNotesConfig;
}

interface AgentConfigFile {
  agents?: Array<Partial<AgentDefinition>>;
}

export interface LoadAgentRegistryOptions {
  configPath: string;
  defaultModel: string;
}

export class AgentRegistry {
  private readonly byId = new Map<string, AgentDefinition>();

  public constructor(private readonly agents: AgentDefinition[]) {
    for (const agent of agents) {
      this.byId.set(agent.agentId, agent);
    }
  }

  public list(): AgentDefinition[] {
    return [...this.agents];
  }

  public get(agentId: string): AgentDefinition | undefined {
    return this.byId.get(agentId);
  }
}

function defaultFolders(agentId: string): AgentNotesConfig {
  return {
    inboxFolder: `LiuClaw/Inbox/${agentId}`,
    outboxFolder: `LiuClaw/Outbox/${agentId}`
  };
}

function buildDefaultMainAgent(defaultModel: string): AgentDefinition {
  return {
    agentId: "main",
    model: defaultModel,
    workspacePath: path.resolve(process.cwd(), "workspace/main"),
    notes: defaultFolders("main")
  };
}

function normalizeAgent(candidate: Partial<AgentDefinition>, defaultModel: string): AgentDefinition {
  const agentId = (candidate.agentId ?? "").trim();
  if (!agentId) {
    throw new Error("agents[].agentId is required");
  }

  return {
    agentId,
    model: (candidate.model ?? defaultModel).trim(),
    workspacePath: path.resolve(
      process.cwd(),
      candidate.workspacePath ?? `workspace/${agentId}`
    ),
    notes: {
      inboxFolder: candidate.notes?.inboxFolder ?? defaultFolders(agentId).inboxFolder,
      outboxFolder: candidate.notes?.outboxFolder ?? defaultFolders(agentId).outboxFolder
    }
  };
}

function normalizeAgents(config: AgentConfigFile, defaultModel: string): AgentDefinition[] {
  if (!config.agents || config.agents.length === 0) {
    return [buildDefaultMainAgent(defaultModel)];
  }

  const out: AgentDefinition[] = [];
  const seen = new Set<string>();
  for (const candidate of config.agents) {
    const normalized = normalizeAgent(candidate, defaultModel);
    if (seen.has(normalized.agentId)) {
      throw new Error(`Duplicate agentId in config: ${normalized.agentId}`);
    }
    seen.add(normalized.agentId);
    out.push(normalized);
  }

  return out;
}

export async function loadAgentRegistry(
  options: LoadAgentRegistryOptions
): Promise<AgentRegistry> {
  const configPath = path.resolve(process.cwd(), options.configPath);

  try {
    await access(configPath);
  } catch (error) {
    const err = error as NodeJS.ErrnoException;
    if (err.code === "ENOENT") {
      return new AgentRegistry([buildDefaultMainAgent(options.defaultModel)]);
    }
    throw error;
  }

  const raw = await readFile(configPath, "utf8");
  const parsed = JSON.parse(raw) as AgentConfigFile;
  return new AgentRegistry(normalizeAgents(parsed, options.defaultModel));
}
