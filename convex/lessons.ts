import { ConvexError, v } from 'convex/values';
import { mutation, query } from './_generated/server';
import { isValidSession } from './sessions';

export const getLesson = query({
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

    const lesson = await ctx.db
      .query('lessonCatalog')
      .withIndex('byTrackAndSlug', (q) => q.eq('track', args.track).eq('lessonSlug', args.lessonSlug))
      .unique();

    if (!lesson) {
      return null;
    }

    const version = await ctx.db
      .query('lessonVersions')
      .withIndex('byLessonAndVersion', (q) => q.eq('lessonCatalogId', lesson._id).eq('version', lesson.currentVersion))
      .unique();

    return {
      lesson,
      version,
    };
  },
});

export const upsertLessonCatalog = mutation({
  args: {
    sessionId: v.id('sessions'),
    track: v.string(),
    lessonSlug: v.string(),
    title: v.string(),
    difficulty: v.union(v.literal('beginner'), v.literal('intermediate'), v.literal('advanced')),
    estimatedMinutes: v.number(),
    version: v.string(),
    lessonPath: v.string(),
    isPublished: v.boolean(),
  },
  handler: async (ctx, args) => {
    const valid = await isValidSession(ctx, { sessionId: args.sessionId });
    if (!valid) {
      throw new ConvexError({ code: 'NotAuthorized', message: 'Invalid session' });
    }

    const now = Date.now();
    const existing = await ctx.db
      .query('lessonCatalog')
      .withIndex('byTrackAndSlug', (q) => q.eq('track', args.track).eq('lessonSlug', args.lessonSlug))
      .unique();

    let lessonCatalogId = existing?._id;
    if (!existing) {
      lessonCatalogId = await ctx.db.insert('lessonCatalog', {
        track: args.track,
        lessonSlug: args.lessonSlug,
        title: args.title,
        difficulty: args.difficulty,
        estimatedMinutes: args.estimatedMinutes,
        currentVersion: args.version,
        isPublished: args.isPublished,
        updatedAt: now,
      });
    } else {
      await ctx.db.patch(existing._id, {
        title: args.title,
        difficulty: args.difficulty,
        estimatedMinutes: args.estimatedMinutes,
        currentVersion: args.version,
        isPublished: args.isPublished,
        updatedAt: now,
      });
    }

    const existingVersion = await ctx.db
      .query('lessonVersions')
      .withIndex('byLessonAndVersion', (q) => q.eq('lessonCatalogId', lessonCatalogId!).eq('version', args.version))
      .unique();

    if (!existingVersion) {
      await ctx.db.insert('lessonVersions', {
        lessonCatalogId: lessonCatalogId!,
        version: args.version,
        lessonPath: args.lessonPath,
        createdAt: now,
      });
    }

    return lessonCatalogId;
  },
});
