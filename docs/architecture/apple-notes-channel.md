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
2. Unprocessed note is parsed as either:
   - default plain prompt, or
   - structured `kindle-to-gemini` command.
3. Plain prompt notes execute through per-agent runtime.
4. `kindle-to-gemini` notes execute this flow:
   - Kindle UI automation opens book, jumps to location, copies excerpt.
   - Playwright (Chrome) submits excerpt + question to Gemini.
5. Reply is written as a new note in `LiuClaw/Outbox/<agentId>`.
6. Source note gets marker: `[liuclaw:processed:<runId>]`.

## Structured command contract

Title:
- `<sessionId>: kindle-to-gemini`

Body:
- `book_title: <title>`
- `location: <positive integer>`
- `question: <question text>`

## Agent/model isolation

- Agent metadata is loaded from `LIUCLAW_AGENTS_CONFIG` JSON file.
- Each agent has independent model and workspace path.
- Session records are stored under `data/sessions/<agentId>/`.

## Permissions

- macOS Automation permission is required for terminal/Node to control Notes via `osascript`.
- Additional permissions are required for `System Events`, `Kindle`, and `Google Chrome` for full Kindle->Gemini automation.
- If permissions are denied, Notes polling logs errors and retries next interval.
