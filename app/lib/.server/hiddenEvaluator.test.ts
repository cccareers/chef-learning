import { describe, expect, it } from 'vitest';
import { runHiddenEvaluation } from './hiddenEvaluator';

describe('hidden evaluator', () => {
  it('does not expose hidden test implementation details in failure feedback', () => {
    const result = runHiddenEvaluation({
      track: 'js-ts',
      lessonSlug: 'functions-basics',
      files: {
        'src/lesson.ts': 'export function addTwoNumbers(a: number, b: number) { return 0; }',
      },
    });

    expect(result.passed).toBe(false);
    expect(result.feedback).not.toContain('expect(');
    expect(result.feedback).not.toContain('addTwoNumbers(10, -4)');
  });

  it('passes hidden checks for a correct intro-variables solution', () => {
    const result = runHiddenEvaluation({
      track: 'js-ts',
      lessonSlug: 'intro-variables',
      files: {
        'src/lesson.ts': "export const courseName = 'AI Tutor'; export const lessonCount = 5;",
      },
    });

    expect(result.passed).toBe(true);
  });
});
