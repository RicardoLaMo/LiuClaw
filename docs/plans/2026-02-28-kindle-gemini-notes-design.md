# LiuClaw Kindle-to-Gemini Notes Automation Design

## Requirement

Enable a Notes-driven scenario where LiuClaw can:
1. locate a Kindle book section by `book title + location`,
2. copy the text,
3. ask Gemini in Chrome,
4. write the reply back to Notes.

## Chosen Approach

Use a hybrid automation stack:
- AppleScript/System Events for Kindle navigation and clipboard extraction.
- Playwright + Chrome for Gemini interaction and answer extraction.

This preserves robust browser automation while still integrating with native macOS Kindle UI constraints.

## Command Contract

Inbox note format:
- Title: `<sessionId>: kindle-to-gemini`
- Body fields:
  - `book_title: <title>`
  - `location: <positive integer>`
  - `question: <question>`

Routing remains folder-based (`LiuClaw/Inbox/<agentId>`).

## Component Additions

- `notes-command.ts`: parse and validate structured commands.
- `kindle-gemini-flow.ts`: orchestrate extractor + Gemini client.
- `kindle-automation.ts`: AppleScript Kindle extractor.
- `gemini-playwright.ts`: Playwright bridge for Gemini web.
- `scripts/run-gemini-playwright.mjs`: runtime script for browser interaction.

## Error Strategy

- Parse/automation errors create an outbox error note and mark source note processed.
- Prevents infinite retry loops on malformed notes or permission issues.

## Testing Strategy

- Unit: command parser behavior.
- Integration-style (mocked): Kindle->Gemini orchestration flow.
- Existing gateway tests verify no regression in multi-agent and sessions.
