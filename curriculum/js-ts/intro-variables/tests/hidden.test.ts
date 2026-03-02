import { describe, expect, it } from 'vitest';
import { courseName, lessonCount } from '../starter/src/lesson';

describe('intro-variables hidden checks', () => {
  it('courseName should be a non-empty string', () => {
    expect(typeof courseName).toBe('string');
    expect(courseName.trim().length).toBeGreaterThan(0);
  });

  it('lessonCount should be an integer greater than 0', () => {
    expect(Number.isInteger(lessonCount)).toBe(true);
    expect(lessonCount).toBeGreaterThan(0);
  });
});
