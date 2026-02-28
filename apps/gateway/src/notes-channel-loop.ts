import {
  AppleNotesAdapter,
  AppleScriptKindleExtractor,
  PlaywrightGeminiClient,
  extractSessionIdFromTitle,
  hasProcessedMarker
} from "@liuclaw/channel-adapters";
import { createRunId } from "@liuclaw/core";
import { AgentDefinition, AgentRegistry } from "./agent-registry.js";
import { AgentRuntimeManager } from "./agent-runtime-manager.js";
import { KindleGeminiFlow } from "./kindle-gemini-flow.js";
import { parseInboundNotesCommand } from "./notes-command.js";
import { SessionStore } from "./session-store.js";

interface NotesChannelLoopOptions {
  registry: AgentRegistry;
  runtimeManager: AgentRuntimeManager;
  sessionStore: SessionStore;
  pollIntervalMs: number;
  geminiUrl?: string;
  geminiTimeoutMs?: number;
  geminiProfileDir?: string;
  kindleSettleDelaySeconds?: number;
  onError?: (error: unknown) => void;
}

export class NotesChannelLoop {
  private readonly adapter = new AppleNotesAdapter();
  private readonly kindleGeminiFlow: KindleGeminiFlow;
  private readonly pollIntervalMs: number;
  private timer: NodeJS.Timeout | undefined;
  private isSyncing = false;

  public constructor(private readonly options: NotesChannelLoopOptions) {
    this.pollIntervalMs = Math.max(1000, options.pollIntervalMs);
    this.kindleGeminiFlow = new KindleGeminiFlow({
      kindleExtractor: new AppleScriptKindleExtractor({
        settleDelaySeconds: options.kindleSettleDelaySeconds
      }),
      geminiClient: new PlaywrightGeminiClient({
        geminiUrl: options.geminiUrl,
        timeoutMs: options.geminiTimeoutMs,
        profileDir: options.geminiProfileDir
      })
    });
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

        const parsed = parseInboundNotesCommand({
          noteId: note.id,
          title: note.title,
          body: note.body
        });

        const runId = createRunId();
        if (parsed.kind === "plain_prompt") {
          if (!parsed.prompt) {
            continue;
          }

          await this.options.sessionStore.appendTurn({
            agentId: agent.agentId,
            sessionId: parsed.sessionId,
            role: "user",
            text: parsed.prompt
          });

          const result = await this.options.runtimeManager.runTurn({
            agentId: agent.agentId,
            prompt: parsed.prompt,
            sessionId: parsed.sessionId
          });

          await this.options.sessionStore.appendTurn({
            agentId: agent.agentId,
            sessionId: parsed.sessionId,
            role: "assistant",
            text: result.output,
            runId: result.runId
          });

          const outTitle = `${parsed.sessionId}: LiuClaw reply`;
          const outBody = [
            `agent: ${agent.agentId}`,
            `model: ${result.model}`,
            `runId: ${result.runId}`,
            "",
            result.output
          ].join("\n");

          await this.adapter.writeOutboxNote(agent.notes.outboxFolder, outTitle, outBody);
          await this.adapter.markProcessed(note.id, result.runId);
          continue;
        }

        await this.options.sessionStore.appendTurn({
          agentId: agent.agentId,
          sessionId: parsed.sessionId,
          role: "user",
          text: [
            `kindle-to-gemini`,
            `book_title: ${parsed.bookTitle}`,
            `location: ${parsed.location}`,
            `question: ${parsed.question}`
          ].join("\n")
        });

        const flowResult = await this.kindleGeminiFlow.run({
          bookTitle: parsed.bookTitle,
          location: parsed.location,
          question: parsed.question
        });

        const composedOutput = [
          `Book: ${parsed.bookTitle}`,
          `Location: ${parsed.location}`,
          `Gemini model: ${flowResult.modelLabel}`,
          "",
          `Question: ${parsed.question}`,
          "",
          `Excerpt:`,
          flowResult.excerpt,
          "",
          `Gemini answer:`,
          flowResult.answer
        ].join("\n");

        await this.options.sessionStore.appendTurn({
          agentId: agent.agentId,
          sessionId: parsed.sessionId,
          role: "assistant",
          text: composedOutput,
          runId
        });

        const outTitle = `${parsed.sessionId}: kindle-to-gemini reply`;
        const outBody = [
          `agent: ${agent.agentId}`,
          `model: ${flowResult.modelLabel}`,
          `runId: ${runId}`,
          "",
          composedOutput
        ].join("\n");

        await this.adapter.writeOutboxNote(agent.notes.outboxFolder, outTitle, outBody);
        await this.adapter.markProcessed(note.id, runId);
      } catch (error) {
        const sessionId = extractSessionIdFromTitle(note.title, note.id);
        const runId = createRunId("error");
        const message =
          error instanceof Error ? error.message : "Unhandled notes processing error";

        try {
          await this.adapter.writeOutboxNote(
            agent.notes.outboxFolder,
            `${sessionId}: LiuClaw error`,
            [`agent: ${agent.agentId}`, `runId: ${runId}`, "", message].join("\n")
          );
          await this.adapter.markProcessed(note.id, runId);
        } catch (writeError) {
          this.options.onError?.(writeError);
        }

        this.options.onError?.(error);
      }
    }
  }
}
