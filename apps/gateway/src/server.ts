import { createServer } from "node:http";
import { GatewayHealth } from "@liuclaw/core";
import { EventFrame, RequestFrame, ResponseFrame, parseInboundFrame } from "@liuclaw/protocol";
import { WebSocketServer, type WebSocket } from "ws";
import { AgentRuntimeManager } from "./agent-runtime-manager.js";
import { loadAgentRegistry } from "./agent-registry.js";
import { GatewayConfig } from "./config.js";
import { NotesChannelLoop } from "./notes-channel-loop.js";
import { SessionStore } from "./session-store.js";

function write(ws: WebSocket, frame: ResponseFrame | EventFrame): void {
  ws.send(JSON.stringify(frame));
}

function writeError(ws: WebSocket, id: string, code: string, message: string): void {
  write(ws, {
    type: "res",
    id,
    ok: false,
    error: { code, message }
  });
}

function createHealth(bootTime: number): GatewayHealth {
  return {
    status: "ok",
    service: "liuclaw-gateway",
    version: "0.2.0",
    uptimeSeconds: Math.floor((Date.now() - bootTime) / 1000)
  };
}

export async function startGateway(config: GatewayConfig): Promise<void> {
  const bootTime = Date.now();
  const agentRegistry = await loadAgentRegistry({
    configPath: config.agentsConfigPath,
    defaultModel: config.defaultModel
  });
  const runtimeManager = new AgentRuntimeManager(agentRegistry);
  const sessionStore = new SessionStore(config.sessionsDir);

  const notesFeatureEnabled = config.notesEnabled && process.platform === "darwin";
  const notesLoop = notesFeatureEnabled
    ? new NotesChannelLoop({
        registry: agentRegistry,
        runtimeManager,
        sessionStore,
        pollIntervalMs: config.notesPollIntervalMs,
        geminiUrl: config.geminiUrl,
        geminiTimeoutMs: config.geminiTimeoutMs,
        geminiProfileDir: config.geminiProfileDir,
        kindleSettleDelaySeconds: config.kindleSettleDelaySeconds,
        onError: (error) => {
          // eslint-disable-next-line no-console
          console.error("[notes-channel]", error);
        }
      })
    : undefined;

  if (config.notesEnabled && !notesFeatureEnabled) {
    // eslint-disable-next-line no-console
    console.warn("[notes-channel] disabled (requires macOS runtime)");
  }

  notesLoop?.start();

  const httpServer = createServer((req, res) => {
    if (req.url === "/healthz") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(createHealth(bootTime)));
      return;
    }

    res.statusCode = 404;
    res.end("not found");
  });

  const wss = new WebSocketServer({ server: httpServer });

  wss.on("connection", (ws) => {
    let connected = false;
    let eventSeq = 0;

    const ticker = setInterval(() => {
      if (!connected) {
        return;
      }

      write(ws, {
        type: "event",
        event: "tick",
        seq: eventSeq++,
        payload: { ts: new Date().toISOString() }
      });
    }, 15000);

    ws.on("close", () => {
      clearInterval(ticker);
    });

    ws.on("message", async (raw) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(String(raw));
      } catch {
        ws.close(1003, "invalid-json");
        return;
      }

      let frame;
      try {
        frame = parseInboundFrame(parsed);
      } catch {
        ws.close(1008, "invalid-frame");
        return;
      }

      if (!connected) {
        if (frame.type !== "connect") {
          ws.close(1008, "connect-required");
          return;
        }

        const expectedToken = config.token;
        const incomingToken = frame.params.auth?.token;
        if (expectedToken && incomingToken !== expectedToken) {
          ws.close(1008, "auth-failed");
          return;
        }

        connected = true;
        write(ws, {
          type: "res",
          id: "connect",
          ok: true,
          payload: {
            status: "connected",
            role: frame.params.role,
            agents: runtimeManager.listAgents().map((agent) => ({
              agentId: agent.agentId,
              model: agent.model
            }))
          }
        });
        return;
      }

      if (frame.type !== "req") {
        ws.close(1008, "req-only-after-connect");
        return;
      }

      await handleRequest(ws, frame, {
        runtimeManager,
        sessionStore,
        bootTime,
        nextSeq: () => eventSeq++,
        notesLoop
      });
    });
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(config.port, config.host, () => resolve());
  });

  // eslint-disable-next-line no-console
  console.log(`LiuClaw gateway listening at ws://${config.host}:${config.port}`);
}

interface RequestContext {
  runtimeManager: AgentRuntimeManager;
  sessionStore: SessionStore;
  bootTime: number;
  nextSeq: () => number;
  notesLoop?: NotesChannelLoop;
}

async function handleRequest(
  ws: WebSocket,
  frame: RequestFrame,
  context: RequestContext
): Promise<void> {
  if (frame.method === "health") {
    write(ws, {
      type: "res",
      id: frame.id,
      ok: true,
      payload: createHealth(context.bootTime)
    });
    return;
  }

  if (frame.method === "agents.list") {
    write(ws, {
      type: "res",
      id: frame.id,
      ok: true,
      payload: {
        agents: context.runtimeManager.listAgents()
      }
    });
    return;
  }

  if (frame.method === "channel.notes.sync") {
    if (!context.notesLoop) {
      writeError(ws, frame.id, "notes_disabled", "Apple Notes channel is disabled");
      return;
    }

    await context.notesLoop.runOnce();
    write(ws, {
      type: "res",
      id: frame.id,
      ok: true,
      payload: { synced: true }
    });
    return;
  }

  if (frame.method === "agent") {
    const params = (frame.params ?? {}) as {
      agentId?: string;
      prompt?: string;
      sessionId?: string;
    };

    if (!params.prompt || typeof params.prompt !== "string") {
      writeError(ws, frame.id, "invalid_params", "agent.prompt is required");
      return;
    }

    const agentId = params.agentId ?? "main";
    if (!context.runtimeManager.hasAgent(agentId)) {
      writeError(ws, frame.id, "unknown_agent", `Unknown agent: ${agentId}`);
      return;
    }

    const sessionId = params.sessionId ?? frame.id;

    try {
      await context.sessionStore.appendTurn({
        agentId,
        sessionId,
        role: "user",
        text: params.prompt
      });

      const result = await context.runtimeManager.runTurn({
        agentId,
        prompt: params.prompt,
        sessionId
      });

      await context.sessionStore.appendTurn({
        agentId,
        sessionId,
        role: "assistant",
        text: result.output,
        runId: result.runId
      });

      write(ws, {
        type: "event",
        event: "agent",
        seq: context.nextSeq(),
        payload: {
          runId: result.runId,
          status: "completed",
          preview: result.output,
          agentId
        }
      });

      write(ws, {
        type: "res",
        id: frame.id,
        ok: true,
        payload: result
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown runtime error";
      writeError(ws, frame.id, "agent_failed", message);
    }

    return;
  }

  writeError(ws, frame.id, "unknown_method", `Unknown method: ${frame.method}`);
}
