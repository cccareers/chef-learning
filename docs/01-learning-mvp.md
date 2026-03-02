# Learning MVP

This fork adds a learning workflow on top of Chef:

- Route: `/learn/:track/:lesson`
- Left side: lesson + checks + tutor
- Right side: existing Chef workbench
- Strict tutor mode (guidance only, no full solutions)
- Visible checks and hidden evaluation pipeline
- Hint penalties integrated into scoring

## Feature Flag

Learning mode is controlled by `LEARNING_MVP_ENABLED`.

- `LEARNING_MVP_ENABLED=0` disables all learning routes/APIs.
- Any other value (or unset) enables learning mode.

## Curriculum Contract

Curriculum content lives in `curriculum/<track>/<lessonSlug>/` with:

- `metadata.json`
- `lesson.md`
- `hints.json`
- `starter/**`
- `tests/visible.test.ts`
- `tests/hidden.test.ts`

Validation script:

```bash
pnpm run curriculum:validate
```

## Runtime Flow

1. Learner opens `/learn/:track/:lesson`.
2. Starter files are written into the webcontainer workspace.
3. `Run Checks` sends lesson files to `/api/learn/visible-check`.
4. Visible results are stored in `lessonAttempts.visibleResult`.
5. `Submit` creates an `evaluationJobs` record and starts hidden evaluation.
6. Client polls `/api/learn/evaluation/:jobId` until finished.
7. Final score uses hidden pass/fail + hint penalties.
8. Progress moves to `passed` only when hidden evaluation passes threshold.

## Core Files

- `app/routes/learn.$track.$lesson.tsx`
- `app/routes/api.tutor.ts`
- `app/routes/api.learn.visible-check.ts`
- `app/routes/api.learn.submit.ts`
- `app/routes/api.learn.evaluation.$jobId.ts`
- `app/lib/.server/visibleChecks.ts`
- `app/lib/.server/hiddenEvaluator.ts`
- `app/lib/learning/scoring.ts`
- `app/lib/flags/learning.ts`
- `convex/attempts.ts`
- `convex/evaluations.ts`
- `convex/hints.ts`
- `convex/progress.ts`
