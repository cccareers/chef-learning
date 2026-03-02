import { describe, expect, it } from 'vitest';
import { enforceTutorGuardrails } from './tutorGuardrails';

describe('tutor guardrails', () => {
  it('rejects direct solution phrasing', () => {
    const result = enforceTutorGuardrails('Here is the complete solution: ...');
    expect(result.safe).toBe(false);
    expect(result.reason).toBe('direct-solution-pattern');
  });

  it('rejects long code snippets', () => {
    const result = enforceTutorGuardrails(
      ['```ts', 'a', 'b', 'c', 'd', 'e', 'f', '```'].join('\n'),
    );
    expect(result.safe).toBe(false);
    expect(result.reason).toBe('code-too-long');
  });

  it('accepts short guidance text', () => {
    const result = enforceTutorGuardrails('Try one small step and rerun your tests.');
    expect(result.safe).toBe(true);
  });
});
