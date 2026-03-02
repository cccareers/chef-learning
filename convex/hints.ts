import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isValidSession } from './sessions';

export const record = mutation({
  args: {
    sessionId: v.id('sessions'),
    attemptId: v.id('lessonAttempts'),
    tier: v.union(v.literal(1), v.literal(2), v.literal(3)),
    penalty: v.number(),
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

    await ctx.db.insert('hintEvents', {
      attemptId: args.attemptId,
      sessionId: args.sessionId,
      tier: args.tier,
      penalty: args.penalty,
      createdAt: Date.now(),
    });

    await ctx.db.patch(args.attemptId, {
      hintPenalty: attempt.hintPenalty + args.penalty,
      updatedAt: Date.now(),
    });
  },
});

export const listForAttempt = query({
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

    return await ctx.db
      .query('hintEvents')
      .withIndex('byAttempt', (q) => q.eq('attemptId', args.attemptId))
      .collect();
  },
});
