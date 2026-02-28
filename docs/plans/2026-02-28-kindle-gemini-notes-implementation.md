# Kindle-to-Gemini Notes Automation Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add full Notes command support for Kindle location extraction and Gemini question-answering in Chrome.

**Architecture:** Extend Notes polling path with structured command parsing and an orchestration layer that composes platform-specific adapters (Kindle extractor + Gemini browser client).

**Tech Stack:** TypeScript, AppleScript/System Events, Node child_process, Playwright (runtime), Vitest.

---

### Task 1: Add command parser and tests

**Files:**
- Create: `apps/gateway/src/notes-command.ts`
- Test: `apps/gateway/test/notes-command.test.ts`

**Steps:**
1. Write failing parser tests for valid command, missing fields, and plain prompt fallback.
2. Implement parser and validation.
3. Run gateway tests.

### Task 2: Add orchestration flow and tests

**Files:**
- Create: `apps/gateway/src/kindle-gemini-flow.ts`
- Test: `apps/gateway/test/kindle-gemini-flow.test.ts`

**Steps:**
1. Write failing tests with fake Kindle and Gemini adapters.
2. Implement flow composition and output surface.
3. Run gateway tests.

### Task 3: Add live adapters

**Files:**
- Create: `packages/channel-adapters/src/kindle-automation.ts`
- Create: `packages/channel-adapters/src/gemini-playwright.ts`
- Create: `scripts/run-gemini-playwright.mjs`
- Modify: `packages/channel-adapters/src/index.ts`

**Steps:**
1. Implement AppleScript Kindle extractor.
2. Implement Playwright Gemini client bridge.
3. Expose adapters from package index.

### Task 4: Integrate into Notes loop

**Files:**
- Modify: `apps/gateway/src/notes-channel-loop.ts`
- Modify: `apps/gateway/src/server.ts`
- Modify: `apps/gateway/src/config.ts`
- Modify: `.env.example`

**Steps:**
1. Route structured commands to Kindle->Gemini flow.
2. Keep plain note prompts on existing runtime path.
3. Add configuration knobs for Gemini URL/profile/timeouts and Kindle timing.
4. Add error outbox handling and processed markers.

### Task 5: Verify and document

**Files:**
- Modify: `README.md`
- Modify: `docs/architecture/apple-notes-channel.md`

**Steps:**
1. Document command format and prerequisites.
2. Run `pnpm test`, `pnpm typecheck`, `pnpm build`.
3. Commit and push.
