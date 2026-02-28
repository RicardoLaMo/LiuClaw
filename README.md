# LiuClaw

LiuClaw is an OpenClaw-inspired, local-first agent gateway for your Mac mini M4.
It is built as a modular monorepo so you can evolve from local experimentation to a multi-agent assistant platform.

## Goals

- Run a secure local WebSocket gateway on macOS.
- Keep protocol, runtime, and channel adapters independently evolvable.
- Support multi-agent routing with per-agent model isolation.
- Use Apple Notes as a practical local communication channel.

## Architecture (Phase 2)

```mermaid
flowchart LR
  CLI[CLI Client] -->|WS| GW[Gateway]
  WS[Other WS Clients] -->|WS| GW
  GW --> PR[Protocol Validation]
  GW --> ARM[AgentRuntimeManager]
  ARM --> AR1[Agent Runtime: main]
  ARM --> AR2[Agent Runtime: research]
  GW --> SS[Session Store]
  GW --> AN[Apple Notes Poll Loop]
  AN --> AI[LiuClaw/Inbox/<agentId>]
  AN --> AO[LiuClaw/Outbox/<agentId>]
```

Detailed architecture:
- `docs/architecture/v1.md`
- `docs/architecture/apple-notes-channel.md`

## Monorepo Layout

- `apps/gateway`: WebSocket gateway daemon + Notes loop
- `apps/cli`: local control/testing CLI
- `packages/protocol`: wire protocol schemas + parsing
- `packages/core`: shared domain types/utilities
- `packages/agent-runtime`: per-agent runtime implementation
- `packages/channel-adapters`: Notes adapter + channel abstractions
- `docs/`: architecture, plans, and skill roadmaps

## macOS M4 Setup

1. Install prerequisites:
   - Node.js 22+
   - pnpm 9+
2. Bootstrap:

```bash
pnpm install
cp .env.example .env
cp config/agents.example.json config/agents.json
pnpm build
pnpm test
```

3. Run gateway:

```bash
pnpm dev
```

4. In another terminal, inspect configured agents:

```bash
pnpm dev:cli -- agents
```

5. Send a direct runtime message through WS:

```bash
pnpm dev:cli -- chat --agent main --message "hello liuclaw"
```

## Apple Notes Channel

### Folder conventions

- Inbox: `LiuClaw/Inbox/<agentId>`
- Outbox: `LiuClaw/Outbox/<agentId>`

### Note title format

- `<sessionId>: <subject>`
- `sessionId` is inferred from the title prefix.

### Processing behavior

- New inbox note body is treated as prompt by default.
- LiuClaw routes by folder `<agentId>`.
- Reply note is written to corresponding outbox folder.
- Source note is marked with `[liuclaw:processed:<runId>]`.

### Kindle -> Gemini command (automated scenario)

Use this note format in `LiuClaw/Inbox/<agentId>`:

- Title: `<sessionId>: kindle-to-gemini`
- Body:

```text
book_title: Deep Work
location: 1287
question: What is the key argument in this section?
```

Execution behavior:

1. LiuClaw activates Kindle, searches the `book_title`, jumps to `location`, and copies text.
2. LiuClaw opens Gemini in Chrome via Playwright and sends excerpt + `question`.
3. LiuClaw writes Gemini's response to `LiuClaw/Outbox/<agentId>`.

Prerequisites:

- macOS Automation permissions for terminal/Node to control `System Events`, `Kindle`, and `Google Chrome`.
- Playwright runtime installed:

```bash
pnpm add -D playwright
```

### Manual trigger

- You can force a poll/sync cycle:

```bash
pnpm dev:cli -- notes-sync
```

## Multi-agent configuration

`config/agents.json` example:

```json
{
  "agents": [
    {
      "agentId": "main",
      "model": "claude-sonnet-4",
      "workspacePath": "workspace/main",
      "notes": {
        "inboxFolder": "LiuClaw/Inbox/main",
        "outboxFolder": "LiuClaw/Outbox/main"
      }
    },
    {
      "agentId": "research",
      "model": "gpt-5",
      "workspacePath": "workspace/research",
      "notes": {
        "inboxFolder": "LiuClaw/Inbox/research",
        "outboxFolder": "LiuClaw/Outbox/research"
      }
    }
  ]
}
```

## Skills roadmap for Claw development

See `docs/skills/claw-agent-development-skills.md` for the recommended workflow and skills stack.
