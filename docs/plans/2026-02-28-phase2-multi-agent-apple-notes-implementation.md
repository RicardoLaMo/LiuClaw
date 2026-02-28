# LiuClaw Phase 2 Multi-Agent + Apple Notes Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add multi-agent routing/workspace isolation and Apple Notes folder-based communication to LiuClaw.

**Architecture:** Introduce AgentRegistry + AgentRuntimeManager + SessionStore in gateway, then wire an AppleNotesAdapter that polls Inbox folders, infers sessions from title, routes to per-agent runtime, and writes replies to Outbox folders.

**Tech Stack:** TypeScript, Node fs/path APIs, ws, osascript(JXA), vitest.

---

### Task 1: Define multi-agent config contracts

**Files:**
- Create: `apps/gateway/src/agent-registry.ts`
- Modify: `apps/gateway/src/config.ts`
- Test: `apps/gateway/test/agent-registry.test.ts`

**Step 1: Write failing tests for config load and fallback main agent.**
**Step 2: Implement registry loader and validations.**
**Step 3: Run tests and iterate.**
**Step 4: Commit.**

### Task 2: Add runtime manager and session store

**Files:**
- Create: `apps/gateway/src/agent-runtime-manager.ts`
- Create: `apps/gateway/src/session-store.ts`
- Modify: `apps/gateway/src/server.ts`
- Test: `apps/gateway/test/session-store.test.ts`

**Step 1: Write failing tests for append/read session turns.**
**Step 2: Implement store + runtime manager.**
**Step 3: Integrate with `agent` handler.**
**Step 4: Run tests and iterate.**
**Step 5: Commit.**

### Task 3: Implement Apple Notes adapter

**Files:**
- Create: `packages/channel-adapters/src/apple-notes.ts`
- Modify: `packages/channel-adapters/src/index.ts`
- Test: `packages/channel-adapters/test/apple-notes.test.ts`

**Step 1: Write failing tests for title parsing and processed marker checks.**
**Step 2: Implement JXA bridge and pure parsing utilities.**
**Step 3: Run tests and iterate.**
**Step 4: Commit.**

### Task 4: Wire Notes channel into gateway loop

**Files:**
- Create: `apps/gateway/src/notes-channel-loop.ts`
- Modify: `apps/gateway/src/server.ts`
- Modify: `.env.example`

**Step 1: Implement poll loop with safe retries.**
**Step 2: Route note commands to runtime manager by folder agent.**
**Step 3: Persist turns + mark processed + emit outbox note.**
**Step 4: Run tests and iterate.**
**Step 5: Commit.**

### Task 5: CLI and docs update

**Files:**
- Modify: `apps/cli/src/index.ts`
- Modify: `README.md`
- Modify: `docs/architecture/v1.md`
- Create: `docs/architecture/apple-notes-channel.md`

**Step 1: Add `agents` CLI command and Notes instructions.**
**Step 2: Document permissions and folder conventions.**
**Step 3: Validate doc consistency.**
**Step 4: Commit and push.**
