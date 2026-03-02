import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isValidSession } from './sessions';

export const enqueue = mutation({
  args: {
    sessionId: v.id('sessions'),
    attemptId: v.id('lessonAttempts'),
    requestPayload: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const attempt = await ctx.db.get(args.attemptId);
    if (!attempt || attempt.sessionId !== args.sessionId) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Attempt not found' });
    }

    await ctx.db.patch(args.attemptId, {
      status: 'submitted',
      updatedAt: Date.now(),
    });

    const now = Date.now();
    return await ctx.db.insert('evaluationJobs', {
      attemptId: args.attemptId,
      sessionId: args.sessionId,
      status: 'queued',
      requestPayload: args.requestPayload,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const get = query({
  args: {
    sessionId: v.id('sessions'),
    jobId: v.id('evaluationJobs'),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const job = await ctx.db.get(args.jobId);
    if (!job || job.sessionId !== args.sessionId) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Evaluation not found' });
    }

    return job;
  },
});

export const markRunning = mutation({
  args: {
    sessionId: v.id('sessions'),
    jobId: v.id('evaluationJobs'),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const job = await ctx.db.get(args.jobId);
    if (!job || job.sessionId !== args.sessionId) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Evaluation not found' });
    }

    await ctx.db.patch(args.jobId, {
      status: 'running',
      updatedAt: Date.now(),
    });
  },
});

export const complete = mutation({
  args: {
    sessionId: v.id('sessions'),
    jobId: v.id('evaluationJobs'),
    passed: v.boolean(),
    score: v.number(),
    feedback: v.string(),
    breakdown: v.optional(
      v.object({
        baseScore: v.number(),
        hintPenalty: v.number(),
        finalScore: v.number(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const job = await ctx.db.get(args.jobId);
    if (!job || job.sessionId !== args.sessionId) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Evaluation not found' });
    }

    const status = args.passed ? 'passed' : 'failed';
    const now = Date.now();

    await ctx.db.patch(args.jobId, {
      status,
      result: {
        score: args.score,
        feedback: args.feedback,
        breakdown: args.breakdown,
      },
      updatedAt: now,
    });

    const attempt = await ctx.db.get(job.attemptId);
    if (!attempt || attempt.sessionId !== args.sessionId) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Attempt not found' });
    }

    await ctx.db.patch(attempt._id, {
      status: args.passed ? 'passed' : 'hidden_failed',
      score: args.score,
      hiddenResult: {
        passed: args.passed,
        feedback: args.feedback,
        breakdown: args.breakdown,
      },
      updatedAt: now,
    });
  },
});
