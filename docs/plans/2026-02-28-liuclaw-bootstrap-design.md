# LiuClaw Bootstrap Design

## Requirement Summary

Build a LiuClaw project that mimics OpenClaw's architecture pattern on a Mac mini M4, initialize repository structure for GitHub, and provide a practical skill system roadmap for Claw agent development.

## Approaches Considered

### Approach A: Direct Fork of OpenClaw

Pros:
- Maximum feature parity quickly.

Cons:
- Large codebase complexity up front.
- Hard to adapt architecture intentionally for your own product decisions.

### Approach B: Clean-Room Architecture Scaffold (Recommended)

Pros:
- Fast onboarding to a manageable codebase.
- Preserves key OpenClaw principles (gateway, typed protocol, modular runtime).
- Easier to evolve with your own priorities.

Cons:
- Requires iterative implementation to reach full parity.

### Approach C: No-code planning only

Pros:
- Zero immediate implementation risk.

Cons:
- No runnable baseline and slower momentum.

## Selected Direction

Use Approach B: create a runnable, typed, architecture-first monorepo scaffold with explicit phase roadmap and skill guidance.

## Success Criteria

- Repository has clear architecture docs and module boundaries.
- Gateway and CLI skeleton run locally on macOS M4.
- CI/test/build scripts exist.
- Skill roadmap is actionable for future Claw agent development.
