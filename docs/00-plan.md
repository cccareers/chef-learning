# Implementation Plan: Learning Fork of Chef (with `PLAN.md` + Phase Gates)

## Summary
This is an execution-ready plan to implement the learning platform fork using the agreed scope:
- Keep Chef baseline architecture.
- Use pnpm for platform workflows.
- Keep npm/WebContainer runtime for learner workspace compatibility.
- No Hono in MVP.
- Strict tutor mode, lesson panel + tutor panel on left, workbench on right.
- Run `pnpm` TypeScript + unit test gates between every phase.

The first implementation step is to write this plan into `[PLAN.md](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/PLAN.md)`.

## Public API / Interface Changes
1. New route: `[learn.$track.$lesson.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/learn.$track.$lesson.tsx)` for lesson workspace.
2. New API: `[api.tutor.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.tutor.ts)` for strict tutor chat.
3. New API: `[api.learn.visible-check.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.visible-check.ts)` for visible checks.
4. New API: `[api.learn.submit.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.submit.ts)` for hidden-eval submission.
5. New API: `[api.learn.evaluation.$jobId.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.evaluation.$jobId.ts)` for eval status polling.
6. New curriculum contract under `[curriculum/](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/curriculum)`.
7. New Convex learning tables/functions in:
- `[convex/schema.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/schema.ts)`
- `[convex/lessons.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/lessons.ts)`
- `[convex/attempts.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/attempts.ts)`
- `[convex/evaluations.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/evaluations.ts)`
- `[convex/hints.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/hints.ts)`
- `[convex/progress.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/progress.ts)`

## Phase-by-Phase Execution (with Mandatory Gates)

1. Phase 0: Repo bootstrap and plan file.
Create fork workspace at `/Users/michaelrobertsjr/projects/ai-tutor/chef-learning`, switch scripts to pnpm-based execution, and write `[PLAN.md](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/PLAN.md)` with this exact plan.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

2. Phase 1: Curriculum system and loader.
Implement lesson file contract + manifest loader utilities in:
- `[app/lib/learning/curriculum.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/learning/curriculum.ts)`
- `[app/lib/learning/types.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/learning/types.ts)`
- `[scripts/validate-curriculum.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/scripts/validate-curriculum.ts)`
Add first seed lessons under `[curriculum/js-ts/](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/curriculum/js-ts)`.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

3. Phase 2: Learning route and layout shell.
Build the new page route + three-pane layout:
- `[learn.$track.$lesson.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/learn.$track.$lesson.tsx)`
- `[LearnWorkspace.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/components/learn/LearnWorkspace.tsx)`
- `[LessonPanel.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/components/learn/LessonPanel.tsx)`
- `[TutorPanel.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/components/learn/TutorPanel.tsx)`
- `[ChecksPanel.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/components/learn/ChecksPanel.tsx)`
Reuse Chef workbench on right, minimal styling, no visual overengineering.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

4. Phase 3: Tutor backend with strict no-solution policy.
Add strict tutor prompt + server route:
- `[app/lib/.server/tutor.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/.server/tutor.ts)`
- `[chef-agent/prompts/tutorSystem.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/chef-agent/prompts/tutorSystem.ts)`
- `[api.tutor.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.tutor.ts)`
Add response guardrail validator in:
- `[app/lib/learning/tutorGuardrails.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/learning/tutorGuardrails.ts)`
Rules enforced: no full solutions, no TODO completion, minimal snippet length, guided questions first.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

5. Phase 4: Convex learning data model and progress.
Add Convex schema + functions for lessons, attempts, hints, evaluations, progress.
Run codegen and integrate generated API usage in learn UI.
Gate after phase: `pnpm exec convex codegen`, then `pnpm run typecheck`, then `pnpm run test`.

6. Phase 5: Visible checks pipeline.
Implement visible check execution endpoint and UI wiring:
- `[api.learn.visible-check.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.visible-check.ts)`
- `[app/lib/.server/visibleChecks.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/.server/visibleChecks.ts)`
- `[ChecksPanel.tsx](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/components/learn/ChecksPanel.tsx)`
Store visible outcomes in `lessonAttempts`.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

7. Phase 6: Hidden evaluation job flow.
Implement submit + poll API and worker-style evaluator integration:
- `[api.learn.submit.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.submit.ts)`
- `[api.learn.evaluation.$jobId.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/routes/api.learn.evaluation.$jobId.ts)`
- `[app/lib/.server/hiddenEvaluator.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/.server/hiddenEvaluator.ts)`
- `[convex/evaluations.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/evaluations.ts)`
Persist deterministic pass/fail + sanitized feedback.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

8. Phase 7: Scoring and hint penalties.
Implement pass/fail + hint penalties in:
- `[app/lib/learning/scoring.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/learning/scoring.ts)`
- `[convex/hints.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/hints.ts)`
- `[convex/progress.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/convex/progress.ts)`
Display final score breakdown in learner UI.
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

9. Phase 8: Hardening, docs, and release flag.
Add tests, docs, and feature flag:
- `[README.md](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/README.md)` learning section
- `[docs/learning-mvp.md](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/docs/learning-mvp.md)`
- `[app/lib/flags/learning.ts](/Users/michaelrobertsjr/projects/ai-tutor/chef-learning/app/lib/flags/learning.ts)`
Gate after phase: `pnpm run typecheck` and `pnpm run test`.

## Required Test Cases and Scenarios
1. Curriculum parsing rejects malformed `metadata.json`.
2. Lesson route loads correct starter files and version.
3. Tutor rejects direct-solution prompts and returns guided response.
4. Tutor snippets remain policy-bounded (small examples only).
5. Visible checks return structured failing assertions.
6. Submit creates evaluation job and transitions `queued -> running -> passed/failed`.
7. Hidden failure feedback never exposes hidden test bodies.
8. Score computation applies hint penalties correctly.
9. Progress updates only on hidden pass.
10. Cross-user access to attempts/evaluations is blocked.

## Simplicity / Maintainability Rules for Implementation
1. Prefer small pure utility functions over abstraction-heavy class hierarchies.
2. Keep new files focused and short.
3. Reuse existing Chef stores/components before adding new state systems.
4. Avoid adding new framework/runtime layers in MVP.
5. Keep strict TypeScript types on all new learning-domain boundaries.

## Assumptions and Defaults
1. Repo path for implementation is `/Users/michaelrobertsjr/projects/ai-tutor/chef-learning`.
2. Bun is installed for host tooling.
3. npm remains the runtime package manager inside WebContainer learner execution.
4. Hidden evaluator executes server-side and can access lesson hidden test files.
5. LTI is deferred to post-MVP.
