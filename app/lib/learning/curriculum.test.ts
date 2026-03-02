import { describe, expect, it } from 'vitest';
import { loadLessonBundle, parseLessonMetadata } from './curriculum';

describe('curriculum parsing', () => {
  it('rejects malformed metadata', () => {
    expect(() =>
      parseLessonMetadata({
        track: 'js-ts',
        lessonSlug: 'bad',
      }),
    ).toThrowError(/metadata.version must be a string/);
  });

  it('loads seeded lesson bundle', async () => {
    const lesson = await loadLessonBundle('js-ts', 'intro-variables');
    expect(lesson.metadata.title).toBe('Intro to Variables');
    expect(lesson.metadata.version).toBe('1.0.0');
    expect(lesson.hints.length).toBe(3);
    expect(lesson.starterFiles['src/lesson.ts']).toContain('courseName');
  });
});
