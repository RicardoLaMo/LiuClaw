import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadAgentRegistry } from "../src/agent-registry.js";

describe("agent registry", () => {
  it("loads multi-agent config and exposes model/workspace metadata", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "liuclaw-agents-"));
    const configPath = path.join(dir, "agents.json");

    await writeFile(
      configPath,
      JSON.stringify(
        {
          agents: [
            {
              agentId: "main",
              model: "claude-sonnet-4",
              workspacePath: "/tmp/main",
              notes: {
                inboxFolder: "LiuClaw/Inbox/main",
                outboxFolder: "LiuClaw/Outbox/main"
              }
            },
            {
              agentId: "work",
              model: "gpt-5",
              workspacePath: "/tmp/work",
              notes: {
                inboxFolder: "LiuClaw/Inbox/work",
                outboxFolder: "LiuClaw/Outbox/work"
              }
            }
          ]
        },
        null,
        2
      ),
      "utf8"
    );

    const registry = await loadAgentRegistry({
      configPath,
      defaultModel: "claude-sonnet-4"
    });

    expect(registry.list()).toHaveLength(2);
    expect(registry.get("work")?.model).toBe("gpt-5");
    expect(registry.get("work")?.notes.inboxFolder).toBe("LiuClaw/Inbox/work");
  });

  it("falls back to a single main agent when config is absent", async () => {
    const registry = await loadAgentRegistry({
      configPath: "/tmp/does-not-exist.json",
      defaultModel: "claude-sonnet-4"
    });

    expect(registry.list()).toHaveLength(1);
    expect(registry.get("main")?.model).toBe("claude-sonnet-4");
    expect(registry.get("main")?.notes.inboxFolder).toBe("LiuClaw/Inbox/main");
  });
});
