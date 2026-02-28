# LiuClaw Skill Stack for Claw Agent Development

Use this stack to keep development systematic and scalable.

## Core Process Skills (always-on)

1. `brainstorming`: clarify goals and constraints before building.
2. `writing-plans`: create implementation plan before touching code.
3. `test-driven-development`: add failing tests before implementation.
4. `verification-before-completion`: run and verify before claiming done.

## Architecture and Agent Design Skills

1. `project-development`: evaluate task-model fit and architecture decisions.
2. `multi-agent-patterns`: design supervisor/sub-agent boundaries.
3. `memory-systems`: introduce persistent memory and recall policies.
4. `tool-design`: keep tool surfaces minimal and composable.
5. `context-fundamentals` + `context-optimization`: control prompt/context cost.

## Quality and Reliability Skills

1. `evaluation` + `advanced-evaluation`: build scoring rubrics and judge pipelines.
2. `systematic-debugging`: isolate defects with evidence-first workflow.
3. `requesting-code-review` and `receiving-code-review`: close the quality loop.
4. `finishing-a-development-branch`: complete integration and merge hygiene.

## Suggested Usage Sequence Per Feature

1. `brainstorming`
2. `writing-plans`
3. `test-driven-development`
4. domain skill (`multi-agent-patterns`, `memory-systems`, etc.)
5. `verification-before-completion`
6. `requesting-code-review`
7. `finishing-a-development-branch`

## Skill Governance for LiuClaw

- Keep skills in workspace `skills/<skill-name>/SKILL.md`.
- Pin external dependencies in each skill's metadata.
- Require security review before enabling third-party skills.
