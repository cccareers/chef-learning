import { describe, expect, it } from 'vitest';
import { courseName, lessonCount } from '../starter/src/lesson';

describe('intro-variables visible checks', () => {
  it('courseName should be AI Tutor', () => {
    expect(courseName).toBe('AI Tutor');
  });

  it('lessonCount should be 5', () => {
    expect(lessonCount).toBe(5);
  });
});
