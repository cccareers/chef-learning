import { describe, expect, it } from 'vitest';
import { addTwoNumbers } from '../starter/src/lesson';

describe('functions-basics hidden checks', () => {
  it('adds mixed sign values', () => {
    expect(addTwoNumbers(10, -4)).toBe(6);
  });

  it('preserves decimal precision for simple decimals', () => {
    expect(addTwoNumbers(1.5, 2.5)).toBe(4);
  });
});
