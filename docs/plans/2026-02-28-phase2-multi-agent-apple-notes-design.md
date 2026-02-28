# LiuClaw Phase 2 Design: Multi-Agent + Apple Notes Channel

## Approved Scope

- Implement Phase 2 multi-agent routing and workspace isolation.
- Add Apple Notes communication channel.
- Infer agent routing from note title/folder structure.
- Support multiple agents with different models.

## Routing and Channel Contract

### Folder convention (default)

- Inbound notes: `LiuClaw/Inbox/<agentId>`
- Outbound notes: `LiuClaw/Outbox/<agentId>`

### Title convention

- Title format: `<sessionId>: <subject>`
- `sessionId` is extracted from title prefix before first `:`.
- If title has no `:`, use note id as fallback session id.

### Process marker

- Processed notes are marked in body with: `[liuclaw:processed:<runId>]`
- Marker prevents duplicate processing across polling cycles.

## Component Design

### AgentRegistry

- Source of truth for agents (`agentId`, `model`, `workspacePath`, notes folders).
- Loaded from JSON config path (`LIUCLAW_AGENTS_CONFIG`).
- Provides lookup and listing APIs.

### AgentRuntimeManager

- Holds isolated runtime instance per `agentId`.
- Uses agent-specific model from registry.
- Enforces agent existence at execution time.

### SessionStore

- File-based storage under `data/sessions/<agentId>/<sessionId>.json`.
- Appends inbound/outbound turns with timestamps and run ids.

### AppleNotesAdapter

- Polls inbox folders on interval.
- Reads notes via `osascript` (JXA).
- Emits normalized inbound messages with inferred `agentId` and `sessionId`.
- Writes responses into outbox folder and marks source note processed.

### Gateway integration

- Existing `agent` method routes through `AgentRuntimeManager`.
- Add `agents.list` request for introspection.
- Start Notes polling loop when enabled.

## Error Handling

- Unknown `agentId`: skip note and emit gateway warning log.
- AppleScript failure: keep loop alive, log error, retry next interval.
- Outbox write failure: do not mark processed.
- Process marker write failure: log and continue; duplicate-safe by output id.

## Security and Permissions

- macOS Automation permissions required for terminal/Node to control Notes.
- No execution of note content as code.
- Gateway token auth remains unchanged.

## Out of Scope

- Real-time push sync from Notes.
- Rich markdown rendering inside notes.
- Full model-provider integration (runtime still placeholder-based).
