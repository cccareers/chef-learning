import { describe, expect, it } from 'vitest';
import { addTwoNumbers } from '../starter/src/lesson';

describe('functions-basics visible checks', () => {
  it('adds positive numbers', () => {
    expect(addTwoNumbers(2, 3)).toBe(5);
  });

  it('adds negative numbers', () => {
    expect(addTwoNumbers(-2, -3)).toBe(-5);
  });
});
