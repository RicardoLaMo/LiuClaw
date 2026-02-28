import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type SessionRole = "user" | "assistant" | "system";

export interface SessionTurn {
  role: SessionRole;
  text: string;
  at: string;
  runId?: string;
}

export interface SessionRecord {
  agentId: string;
  sessionId: string;
  turns: SessionTurn[];
}

interface AppendTurnInput {
  agentId: string;
  sessionId: string;
  role: SessionRole;
  text: string;
  runId?: string;
}

function safeSegment(segment: string): string {
  return segment.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export class SessionStore {
  public constructor(private readonly rootDir: string) {}

  public async readSession(agentId: string, sessionId: string): Promise<SessionRecord> {
    const filePath = this.resolveFilePath(agentId, sessionId);
    try {
      const raw = await readFile(filePath, "utf8");
      return JSON.parse(raw) as SessionRecord;
    } catch (error) {
      const err = error as NodeJS.ErrnoException;
      if (err.code === "ENOENT") {
        return {
          agentId,
          sessionId,
          turns: []
        };
      }
      throw error;
    }
  }

  public async appendTurn(input: AppendTurnInput): Promise<void> {
    const record = await this.readSession(input.agentId, input.sessionId);
    record.turns.push({
      role: input.role,
      text: input.text,
      at: new Date().toISOString(),
      runId: input.runId
    });

    const filePath = this.resolveFilePath(input.agentId, input.sessionId);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, JSON.stringify(record, null, 2), "utf8");
  }

  private resolveFilePath(agentId: string, sessionId: string): string {
    return path.join(this.rootDir, safeSegment(agentId), `${safeSegment(sessionId)}.json`);
  }
}
