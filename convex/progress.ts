import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isValidSession } from './sessions';

export const get = query({
  args: {
    sessionId: v.id('sessions'),
    track: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    if (!args.track) {
      const all = await ctx.db.query('learnerProgress').collect();
      return all.filter((item) => item.sessionId === args.sessionId);
    }

    const results = await ctx.db.query('learnerProgress').collect();
    return results.filter((item) => item.sessionId === args.sessionId && item.track === args.track);
  },
});

export const upsertFromAttempt = mutation({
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

    const existing = await ctx.db
      .query('learnerProgress')
      .withIndex('byLearnerAndLesson', (q) =>
        q.eq('sessionId', args.sessionId).eq('track', attempt.track).eq('lessonSlug', attempt.lessonSlug),
      )
      .unique();

    const now = Date.now();
    const nextStatus = attempt.status === 'passed' ? 'passed' : 'in_progress';

    if (!existing) {
      await ctx.db.insert('learnerProgress', {
        sessionId: args.sessionId,
        track: attempt.track,
        lessonSlug: attempt.lessonSlug,
        latestAttemptId: attempt._id,
        status: nextStatus,
        bestScore: attempt.score,
        completedAt: attempt.status === 'passed' ? now : undefined,
        updatedAt: now,
      });
      return;
    }

    await ctx.db.patch(existing._id, {
      latestAttemptId: attempt._id,
      status: nextStatus,
      bestScore:
        typeof attempt.score === 'number' && typeof existing.bestScore === 'number'
          ? Math.max(existing.bestScore, attempt.score)
          : attempt.score ?? existing.bestScore,
      completedAt: attempt.status === 'passed' ? now : existing.completedAt,
      updatedAt: now,
    });
  },
});
