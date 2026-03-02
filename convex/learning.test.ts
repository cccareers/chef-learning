import { describe, expect, it } from 'vitest';
import { convexTest } from 'convex-test';
import { anyApi } from 'convex/server';
import schema from './schema';
import { modules } from './test.setup';

function setupLearningUsers() {
  const test = convexTest(schema, modules);
  const learnerA = test.withIdentity({
    name: 'Learner A',
    issuer: 'https://example.test',
    subject: 'learner-a',
    tokenIdentifier: 'test|learner-a',
    convex_member_id: 'member-a',
  });
  const learnerB = test.withIdentity({
    name: 'Learner B',
    issuer: 'https://example.test',
    subject: 'learner-b',
    tokenIdentifier: 'test|learner-b',
    convex_member_id: 'member-b',
  });
  return { learnerA, learnerB };
}

describe('learning flow', () => {
  it('evaluation job transitions queued -> running -> passed', async () => {
    const { learnerA } = setupLearningUsers();
    const sessionId = await learnerA.mutation(anyApi.sessions.startSession);

    const attemptId = await learnerA.mutation(anyApi.attempts.start, {
      sessionId,
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      lessonVersion: '1.0.0',
    });

    const jobId = await learnerA.mutation(anyApi.evaluations.enqueue, {
      sessionId,
      attemptId,
    });

    let job = await learnerA.query(anyApi.evaluations.get, {
      sessionId,
      jobId,
    });
    expect(job.status).toBe('queued');

    await learnerA.mutation(anyApi.evaluations.markRunning, {
      sessionId,
      jobId,
    });

    job = await learnerA.query(anyApi.evaluations.get, {
      sessionId,
      jobId,
    });
    expect(job.status).toBe('running');

    await learnerA.mutation(anyApi.evaluations.complete, {
      sessionId,
      jobId,
      passed: true,
      score: 95,
      feedback: 'Hidden checks passed.',
      breakdown: {
        baseScore: 100,
        hintPenalty: 5,
        finalScore: 95,
      },
    });

    job = await learnerA.query(anyApi.evaluations.get, {
      sessionId,
      jobId,
    });
    expect(job.status).toBe('passed');
    expect(job.result?.score).toBe(95);
  });

  it('progress only reaches passed after hidden pass', async () => {
    const { learnerA } = setupLearningUsers();
    const sessionId = await learnerA.mutation(anyApi.sessions.startSession);

    const failedAttemptId = await learnerA.mutation(anyApi.attempts.start, {
      sessionId,
      track: 'js-ts',
      lessonSlug: 'functions-basics',
      lessonVersion: '1.0.0',
    });

    const failedJobId = await learnerA.mutation(anyApi.evaluations.enqueue, {
      sessionId,
      attemptId: failedAttemptId,
    });

    await learnerA.mutation(anyApi.evaluations.complete, {
      sessionId,
      jobId: failedJobId,
      passed: false,
      score: 50,
      feedback: 'Hidden checks failed.',
      breakdown: {
        baseScore: 100,
        hintPenalty: 50,
        finalScore: 50,
      },
    });

    await learnerA.mutation(anyApi.progress.upsertFromAttempt, {
      sessionId,
      attemptId: failedAttemptId,
    });

    let progress = await learnerA.query(anyApi.progress.get, {
      sessionId,
      track: 'js-ts',
    });

    expect(progress).toHaveLength(1);
    expect(progress[0].status).toBe('in_progress');

    const passedAttemptId = await learnerA.mutation(anyApi.attempts.start, {
      sessionId,
      track: 'js-ts',
      lessonSlug: 'functions-basics',
      lessonVersion: '1.0.0',
    });

    const passedJobId = await learnerA.mutation(anyApi.evaluations.enqueue, {
      sessionId,
      attemptId: passedAttemptId,
    });

    await learnerA.mutation(anyApi.evaluations.complete, {
      sessionId,
      jobId: passedJobId,
      passed: true,
      score: 100,
      feedback: 'Hidden checks passed.',
      breakdown: {
        baseScore: 100,
        hintPenalty: 0,
        finalScore: 100,
      },
    });

    await learnerA.mutation(anyApi.progress.upsertFromAttempt, {
      sessionId,
      attemptId: passedAttemptId,
    });

    progress = await learnerA.query(anyApi.progress.get, {
      sessionId,
      track: 'js-ts',
    });

    expect(progress).toHaveLength(1);
    expect(progress[0].status).toBe('passed');
  });

  it('blocks cross-user access to attempts and evaluations', async () => {
    const { learnerA, learnerB } = setupLearningUsers();
    const sessionA = await learnerA.mutation(anyApi.sessions.startSession);
    const sessionB = await learnerB.mutation(anyApi.sessions.startSession);

    const attemptId = await learnerA.mutation(anyApi.attempts.start, {
      sessionId: sessionA,
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      lessonVersion: '1.0.0',
    });

    const jobId = await learnerA.mutation(anyApi.evaluations.enqueue, {
      sessionId: sessionA,
      attemptId,
    });

    await expect(
      learnerB.query(anyApi.attempts.getById, {
        sessionId: sessionB,
        attemptId,
      }),
    ).rejects.toThrow();

    await expect(
      learnerB.query(anyApi.evaluations.get, {
        sessionId: sessionB,
        jobId,
      }),
    ).rejects.toThrow();
  });
});
