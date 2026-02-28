import { createServer } from "node:http";
import { AgentRuntime } from "@liuclaw/agent-runtime";
import { GatewayHealth } from "@liuclaw/core";
import {
  EventFrame,
  RequestFrame,
  ResponseFrame,
  parseInboundFrame
} from "@liuclaw/protocol";
import { WebSocketServer, type WebSocket } from "ws";
import { GatewayConfig } from "./config.js";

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

export async function startGateway(config: GatewayConfig): Promise<void> {
  const bootTime = Date.now();
  const runtime = new AgentRuntime({ defaultModel: config.defaultModel });

  const httpServer = createServer((req, res) => {
    if (req.url === "/healthz") {
      const health: GatewayHealth = {
        status: "ok",
        service: "liuclaw-gateway",
        version: "0.1.0",
        uptimeSeconds: Math.floor((Date.now() - bootTime) / 1000)
      };
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(health));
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
            role: frame.params.role
          }
        });
        return;
      }

      if (frame.type !== "req") {
        ws.close(1008, "req-only-after-connect");
        return;
      }

      await handleRequest(ws, frame, runtime, bootTime, () => eventSeq++);
    });
  });

  await new Promise<void>((resolve) => {
    httpServer.listen(config.port, config.host, () => resolve());
  });

  // eslint-disable-next-line no-console
  console.log(`LiuClaw gateway listening at ws://${config.host}:${config.port}`);
}

async function handleRequest(
  ws: WebSocket,
  frame: RequestFrame,
  runtime: AgentRuntime,
  bootTime: number,
  nextSeq: () => number
): Promise<void> {
  if (frame.method === "health") {
    const health: GatewayHealth = {
      status: "ok",
      service: "liuclaw-gateway",
      version: "0.1.0",
      uptimeSeconds: Math.floor((Date.now() - bootTime) / 1000)
    };

    write(ws, {
      type: "res",
      id: frame.id,
      ok: true,
      payload: health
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

    const result = await runtime.runTurn({
      agentId: params.agentId ?? "main",
      prompt: params.prompt,
      sessionId: params.sessionId
    });

    write(ws, {
      type: "event",
      event: "agent",
      seq: nextSeq(),
      payload: {
        runId: result.runId,
        status: "completed",
        preview: result.output
      }
    });

    write(ws, {
      type: "res",
      id: frame.id,
      ok: true,
      payload: result
    });
    return;
  }

  writeError(ws, frame.id, "unknown_method", `Unknown method: ${frame.method}`);
}
