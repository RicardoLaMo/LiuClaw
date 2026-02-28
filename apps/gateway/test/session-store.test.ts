import { mkdtemp, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SessionStore } from "../src/session-store.js";

describe("session store", () => {
  it("persists turns under per-agent session files", async () => {
    const rootDir = await mkdtemp(path.join(os.tmpdir(), "liuclaw-sessions-"));
    const store = new SessionStore(rootDir);

    await store.appendTurn({
      agentId: "work",
      sessionId: "planning",
      role: "user",
      text: "draft roadmap"
    });

    await store.appendTurn({
      agentId: "work",
      sessionId: "planning",
      role: "assistant",
      text: "here is the roadmap",
      runId: "run_123"
    });

    const session = await store.readSession("work", "planning");
    expect(session.turns).toHaveLength(2);
    expect(session.turns[1]?.runId).toBe("run_123");

    const file = path.join(rootDir, "work", "planning.json");
    const raw = await readFile(file, "utf8");
    expect(raw).toContain("draft roadmap");
    expect(raw).toContain("here is the roadmap");
  });
});
