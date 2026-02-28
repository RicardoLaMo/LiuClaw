#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { Command } from "commander";
import { ResponseFrame } from "@liuclaw/protocol";
import WebSocket from "ws";

interface CliOptions {
  gateway: string;
  token?: string;
}

interface RequestOptions extends CliOptions {
  onEvent?: (eventName: string, payload: unknown) => void;
}

function connect(options: CliOptions): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(options.gateway);

    const closeHandler = () => reject(new Error("socket closed before connect ack"));
    ws.on("close", closeHandler);
    ws.on("error", (error) => reject(error));

    ws.on("open", () => {
      ws.send(
        JSON.stringify({
          type: "connect",
          params: {
            role: "client",
            auth: options.token ? { token: options.token } : undefined
          }
        })
      );
    });

    ws.on("message", (raw) => {
      try {
        const parsed = JSON.parse(String(raw)) as ResponseFrame;
        if (parsed.type === "res" && parsed.id === "connect" && parsed.ok) {
          ws.removeListener("close", closeHandler);
          resolve(ws);
        }
      } catch {
        // Ignore non-connect payloads while waiting for handshake response.
      }
    });
  });
}

async function requestGateway(
  method: string,
  params: unknown,
  options: RequestOptions
): Promise<unknown> {
  const ws = await connect(options);
  const reqId = randomUUID();

  return new Promise((resolve, reject) => {
    ws.on("message", (raw) => {
      const frame = JSON.parse(String(raw));

      if (frame.type === "event") {
        options.onEvent?.(frame.event, frame.payload);
        return;
      }

      if (frame.type === "res" && frame.id === reqId) {
        ws.close();
        if (frame.ok) {
          resolve(frame.payload);
          return;
        }

        reject(new Error(frame.error?.message ?? "request failed"));
      }
    });

    ws.on("error", (error) => reject(error));
    ws.on("close", () => {
      // Connection close after response is expected; ignore if already settled.
    });

    ws.send(
      JSON.stringify({
        type: "req",
        id: reqId,
        method,
        params
      })
    );
  });
}

const program = new Command();
program
  .name("liuclaw-cli")
  .description("LiuClaw development CLI")
  .option("--gateway <url>", "Gateway websocket URL", "ws://127.0.0.1:18789")
  .option("--token <token>", "Gateway auth token");

program
  .command("chat")
  .requiredOption("--message <text>", "Message to send")
  .option("--agent <agentId>", "Target agent", "main")
  .option("--session <sessionId>", "Session id")
  .action(async (cmd) => {
    const global = program.opts<{ gateway: string; token?: string }>();

    const payload = await requestGateway(
      "agent",
      {
        agentId: cmd.agent,
        prompt: cmd.message,
        sessionId: cmd.session
      },
      {
        ...global,
        onEvent: (eventName, eventPayload) => {
          if (eventName === "agent") {
            // eslint-disable-next-line no-console
            console.log(`[event] ${JSON.stringify(eventPayload)}`);
          }
        }
      }
    );

    // eslint-disable-next-line no-console
    console.log(JSON.stringify(payload, null, 2));
  });

program.command("agents").action(async () => {
  const global = program.opts<{ gateway: string; token?: string }>();
  const payload = await requestGateway("agents.list", {}, global);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(payload, null, 2));
});

program.command("notes-sync").action(async () => {
  const global = program.opts<{ gateway: string; token?: string }>();
  const payload = await requestGateway("channel.notes.sync", {}, global);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(payload, null, 2));
});

program.command("health").action(async () => {
  const global = program.opts<{ gateway: string; token?: string }>();
  const payload = await requestGateway("health", {}, global);
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(payload, null, 2));
});

program.parseAsync(process.argv).catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
