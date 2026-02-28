# LiuClaw Bootstrap Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Create a production-oriented LiuClaw bootstrap repository inspired by OpenClaw architecture.

**Architecture:** Build a pnpm TypeScript monorepo with strict boundaries: Gateway app, CLI app, and reusable protocol/core/runtime packages. Establish documentation and CI first to keep implementation iterative and low-risk.

**Tech Stack:** Node.js 22, pnpm workspaces, TypeScript, ws, zod, vitest, GitHub Actions.

---

### Task 1: Repository skeleton and workspace config

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `tsconfig.base.json`
- Create: `.gitignore`
- Create: `.editorconfig`
- Create: `.nvmrc`

**Step 1:** Add workspace and scripts.
**Step 2:** Add shared TypeScript baseline.
**Step 3:** Add ignore/editor standards.
**Step 4:** Validate script resolution with `pnpm -r --help` after install.
**Step 5:** Commit as `chore: initialize monorepo foundation`.

### Task 2: Protocol and core packages

**Files:**
- Create: `packages/protocol/*`
- Create: `packages/core/*`
- Test: `packages/protocol/test/protocol.test.ts`

**Step 1:** Implement schema-first wire envelopes.
**Step 2:** Export runtime parser utilities.
**Step 3:** Add core domain types.
**Step 4:** Add protocol validation tests.
**Step 5:** Commit as `feat: add protocol and core contracts`.

### Task 3: Gateway and CLI bootstrap

**Files:**
- Create: `apps/gateway/*`
- Create: `apps/cli/*`

**Step 1:** Implement WS handshake/auth flow.
**Step 2:** Implement `health` and `agent` request handlers.
**Step 3:** Implement CLI `chat` command to exercise gateway.
**Step 4:** Manual verify with local run commands.
**Step 5:** Commit as `feat: add gateway and CLI bootstrap`.

### Task 4: Docs and skill roadmap

**Files:**
- Create: `README.md`
- Create: `docs/architecture/v1.md`
- Create: `docs/skills/claw-agent-development-skills.md`

**Step 1:** Document architecture and boundaries.
**Step 2:** Add phase roadmap.
**Step 3:** Add skill map for development workflow.
**Step 4:** Commit as `docs: add architecture and skills roadmap`.

### Task 5: CI and repository hygiene

**Files:**
- Create: `.github/workflows/ci.yml`
- Create: `.github/ISSUE_TEMPLATE/bug_report.md`
- Create: `.github/ISSUE_TEMPLATE/feature_request.md`
- Create: `.github/pull_request_template.md`

**Step 1:** Add CI pipeline for install/build/test/typecheck.
**Step 2:** Add standard GitHub templates.
**Step 3:** Verify workflow syntax.
**Step 4:** Commit as `chore: add ci and github templates`.
