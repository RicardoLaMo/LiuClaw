#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { Command } from "commander";
import { ResponseFrame } from "@liuclaw/protocol";
import WebSocket from "ws";

interface CliOptions {
  gateway: string;
  token?: string;
}

function connect(options: CliOptions): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(options.gateway);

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
          ws.removeAllListeners("message");
          resolve(ws);
          return;
        }
      } catch {
        // ignore non-connect frames while bootstrapping
      }
    });

    ws.on("error", (error) => reject(error));
    ws.on("close", () => reject(new Error("socket closed before connect ack")));
  });
}

async function runChat(message: string, options: CliOptions): Promise<void> {
  const ws = await connect(options);

  const reqId = randomUUID();
  ws.on("message", (raw) => {
    const frame = JSON.parse(String(raw));

    if (frame.type === "event" && frame.event === "agent") {
      // eslint-disable-next-line no-console
      console.log(`[event] ${JSON.stringify(frame.payload)}`);
      return;
    }

    if (frame.type === "res" && frame.id === reqId) {
      // eslint-disable-next-line no-console
      console.log(JSON.stringify(frame.payload, null, 2));
      ws.close();
    }
  });

  ws.send(
    JSON.stringify({
      type: "req",
      id: reqId,
      method: "agent",
      params: {
        agentId: "main",
        prompt: message
      }
    })
  );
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
  .action(async (cmd) => {
    const global = program.opts<{ gateway: string; token?: string }>();
    await runChat(cmd.message, {
      gateway: global.gateway,
      token: global.token
    });
  });

program.parseAsync(process.argv).catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exitCode = 1;
});
