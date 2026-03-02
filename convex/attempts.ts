import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isValidSession } from './sessions';

export const start = mutation({
  args: {
    sessionId: v.id('sessions'),
    track: v.string(),
    lessonSlug: v.string(),
    lessonVersion: v.string(),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const now = Date.now();
    return await ctx.db.insert('lessonAttempts', {
      sessionId: args.sessionId,
      track: args.track,
      lessonSlug: args.lessonSlug,
      lessonVersion: args.lessonVersion,
      status: 'started',
      hintPenalty: 0,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getById = query({
  args: {
    sessionId: v.id('sessions'),
    attemptId: v.id('lessonAttempts'),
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

    return attempt;
  },
});

export const recordVisibleResult = mutation({
  args: {
    sessionId: v.id('sessions'),
    attemptId: v.id('lessonAttempts'),
    passed: v.boolean(),
    details: v.optional(v.any()),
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
      status: args.passed ? 'started' : 'visible_failed',
      visibleResult: {
        passed: args.passed,
        details: args.details,
      },
      updatedAt: Date.now(),
    });
  },
});

export const markSubmitted = mutation({
  args: {
    sessionId: v.id('sessions'),
    attemptId: v.id('lessonAttempts'),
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
  },
});

export const getForLesson = query({
  args: {
    sessionId: v.id('sessions'),
    track: v.string(),
    lessonSlug: v.string(),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    return await ctx.db
      .query('lessonAttempts')
      .withIndex('byLearnerAndLesson', (q) =>
        q.eq('sessionId', args.sessionId).eq('track', args.track).eq('lessonSlug', args.lessonSlug),
      )
      .order('desc')
      .collect();
  },
});
