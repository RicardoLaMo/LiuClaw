# LiuClaw

LiuClaw is an OpenClaw-inspired, local-first agent gateway project for your Mac mini M4.
It starts with a clean architecture and minimal runtime so you can iterate toward a full multi-channel assistant.

## Goals

- Run a secure local WebSocket gateway on macOS.
- Keep agent runtime, protocol, and channel adapters modular.
- Support future multi-agent routing and workspace-scoped skills.
- Stay production-oriented: typed protocol, testable modules, CI from day one.

## Architecture (v1)

```mermaid
flowchart LR
  CLI[CLI Client] -->|WS| GW[Gateway]
  UIs[Future UI / Channels] -->|WS| GW
  GW --> PR[Protocol Validation]
  GW --> AR[Agent Runtime]
  GW --> CA[Channel Adapter Registry]
  AR --> SK[Workspace Skills]
  AR --> MEM[Memory Layer]
```

Detailed architecture: `docs/architecture/v1.md`

## Monorepo Layout

- `apps/gateway`: WebSocket gateway daemon
- `apps/cli`: local control/testing CLI
- `packages/protocol`: wire protocol schemas + parsing
- `packages/core`: shared domain types/utilities
- `packages/agent-runtime`: agent execution orchestration
- `packages/channel-adapters`: channel adapter interfaces/registry
- `docs/`: architecture, plans, and skill roadmaps

## macOS M4 Setup

1. Install prerequisites:
   - Node.js 22+
   - pnpm 9+
2. Bootstrap:

```bash
pnpm install
cp .env.example .env
pnpm build
pnpm test
```

3. Run gateway:

```bash
pnpm dev
```

4. In another terminal, run CLI:

```bash
pnpm dev:cli -- chat --message "hello liuclaw"
```

## Roadmap

- Phase 1: local gateway + typed protocol + single-agent runtime
- Phase 2: multi-agent routing and workspace isolation
- Phase 3: channel connectors (Telegram/Discord/WhatsApp)
- Phase 4: memory + evaluation + tool ecosystem

## Skills Roadmap for Claw Development

See `docs/skills/claw-agent-development-skills.md` for the curated skill stack to build LiuClaw effectively.
