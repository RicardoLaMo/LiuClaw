# Apple Notes Channel (Phase 2)

## Purpose

Use Apple Notes as a local communication channel where each agent has a dedicated inbox and outbox folder.

## Folder conventions

- Inbox: `LiuClaw/Inbox/<agentId>`
- Outbox: `LiuClaw/Outbox/<agentId>`

## Title conventions

- Title format: `<sessionId>: <subject>`
- `sessionId` routes turns to the same per-agent session file.

## Processing model

1. Gateway poll loop reads all notes in each agent inbox folder.
2. Unprocessed note body is normalized into prompt text.
3. Runtime executes with that `agentId` and its configured model.
4. Reply is written as a new note in `LiuClaw/Outbox/<agentId>`.
5. Source note gets marker: `[liuclaw:processed:<runId>]`.

## Agent/model isolation

- Agent metadata is loaded from `LIUCLAW_AGENTS_CONFIG` JSON file.
- Each agent has independent model and workspace path.
- Session records are stored under `data/sessions/<agentId>/`.

## Permissions

- macOS Automation permission is required for terminal/Node to control Notes via `osascript`.
- If permissions are denied, Notes polling logs errors and retries next interval.
