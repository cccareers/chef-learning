import { describe, expect, it } from 'vitest';
import { findNextLessonForTrack, loadLessonBundle, parseLessonMetadata } from './curriculum';

describe('curriculum parsing', () => {
  it('rejects malformed metadata', () => {
    expect(() =>
      parseLessonMetadata({
        track: 'js-ts',
        lessonSlug: 'bad',
      }),
    ).toThrowError(/metadata.version must be a string/);
  });

  it('requires workspace.visibleFiles', () => {
    expect(() =>
      parseLessonMetadata({
        track: 'js-ts',
        lessonSlug: 'intro-variables',
        version: '1.0.0',
        title: 'Intro to Variables',
        difficulty: 'beginner',
        estimatedMinutes: 10,
        prerequisites: [],
        learningObjectives: [],
        passThreshold: 100,
        hintPenalty: { tier1: 10, tier2: 20, tier3: 30 },
      }),
    ).toThrowError(/metadata.workspace must be an object/);
  });

  it('defaults workspace capabilities to code-only', () => {
    const metadata = parseLessonMetadata({
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      version: '1.0.0',
      title: 'Intro to Variables',
      difficulty: 'beginner',
      estimatedMinutes: 10,
      prerequisites: [],
      learningObjectives: [],
      passThreshold: 100,
      hintPenalty: { tier1: 10, tier2: 20, tier3: 30 },
      workspace: {
        visibleFiles: ['src/lesson.ts'],
      },
    });

    expect(metadata.workspace.capabilities).toEqual({
      preview: false,
      database: false,
      terminal: false,
    });
  });

  it('loads seeded lesson bundle', async () => {
    const lesson = await loadLessonBundle('js-ts', 'intro-variables');
    expect(lesson.metadata.title).toBe('Intro to Variables');
    expect(lesson.metadata.version).toBe('1.0.0');
    expect(lesson.hints.length).toBe(3);
    expect(lesson.starterFiles['src/lesson.ts']).toContain('courseName');
  });

  it('finds the next lesson from prerequisites', async () => {
    const nextLesson = await findNextLessonForTrack('js-ts', 'intro-variables');
    expect(nextLesson?.lessonSlug).toBe('functions-basics');
  });
});
