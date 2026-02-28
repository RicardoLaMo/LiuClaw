import {
  AppleNotesAdapter,
  extractSessionIdFromTitle,
  hasProcessedMarker,
  stripNoteFormatting
} from "@liuclaw/channel-adapters";
import { AgentDefinition, AgentRegistry } from "./agent-registry.js";
import { AgentRuntimeManager } from "./agent-runtime-manager.js";
import { SessionStore } from "./session-store.js";

interface NotesChannelLoopOptions {
  registry: AgentRegistry;
  runtimeManager: AgentRuntimeManager;
  sessionStore: SessionStore;
  pollIntervalMs: number;
  onError?: (error: unknown) => void;
}

export class NotesChannelLoop {
  private readonly adapter = new AppleNotesAdapter();
  private readonly pollIntervalMs: number;
  private timer: NodeJS.Timeout | undefined;
  private isSyncing = false;

  public constructor(private readonly options: NotesChannelLoopOptions) {
    this.pollIntervalMs = Math.max(1000, options.pollIntervalMs);
  }

  public start(): void {
    if (this.timer) {
      return;
    }

    this.timer = setInterval(() => {
      void this.runOnce();
    }, this.pollIntervalMs);

    void this.runOnce();
  }

  public stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  public async runOnce(): Promise<void> {
    if (this.isSyncing) {
      return;
    }

    this.isSyncing = true;

    try {
      for (const agent of this.options.registry.list()) {
        await this.processAgentInbox(agent);
      }
    } catch (error) {
      this.options.onError?.(error);
    } finally {
      this.isSyncing = false;
    }
  }

  private async processAgentInbox(agent: AgentDefinition): Promise<void> {
    const notes = await this.adapter.listInboxNotes(agent.notes.inboxFolder);

    for (const note of notes) {
      try {
        if (hasProcessedMarker(note.body)) {
          continue;
        }

        const prompt = stripNoteFormatting(note.body);
        if (!prompt) {
          continue;
        }

        const sessionId = extractSessionIdFromTitle(note.title, note.id);

        await this.options.sessionStore.appendTurn({
          agentId: agent.agentId,
          sessionId,
          role: "user",
          text: prompt
        });

        const result = await this.options.runtimeManager.runTurn({
          agentId: agent.agentId,
          prompt,
          sessionId
        });

        await this.options.sessionStore.appendTurn({
          agentId: agent.agentId,
          sessionId,
          role: "assistant",
          text: result.output,
          runId: result.runId
        });

        const outTitle = `${sessionId}: LiuClaw reply`;
        const outBody = [
          `agent: ${agent.agentId}`,
          `model: ${result.model}`,
          `runId: ${result.runId}`,
          "",
          result.output
        ].join("\n");

        await this.adapter.writeOutboxNote(agent.notes.outboxFolder, outTitle, outBody);
        await this.adapter.markProcessed(note.id, result.runId);
      } catch (error) {
        this.options.onError?.(error);
      }
    }
  }
}
