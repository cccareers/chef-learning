import { describe, expect, it } from 'vitest';
import { runVisibleChecks } from './visibleChecks';

describe('visible checks', () => {
  it('returns structured failing assertions', () => {
    const result = runVisibleChecks({
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      files: {
        'src/lesson.ts': "export const courseName = ''; export const lessonCount = 0;",
      },
    });

    expect(result.passed).toBe(false);
    expect(result.checks.length).toBeGreaterThan(0);
    expect(result.checks.some((check) => !check.passed)).toBe(true);
    expect(result.checks[0]).toHaveProperty('id');
    expect(result.checks[0]).toHaveProperty('message');
  });

  it('passes intro-variables when answer is correct', () => {
    const result = runVisibleChecks({
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      files: {
        'src/lesson.ts': "export const courseName = 'AI Tutor'; export const lessonCount = 5;",
      },
    });

    expect(result.passed).toBe(true);
    expect(result.checks.every((check) => check.passed)).toBe(true);
  });
});
