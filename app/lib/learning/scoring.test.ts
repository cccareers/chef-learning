import { describe, expect, it } from 'vitest';
import { computeScore } from './scoring';

describe('scoring', () => {
  it('applies hint penalties to final score', () => {
    const result = computeScore({
      baseScore: 100,
      hintPenalty: 30,
      passThreshold: 80,
      hiddenPassed: true,
    });

    expect(result.finalScore).toBe(70);
    expect(result.passed).toBe(false);
  });

  it('requires hidden pass even if final score meets threshold', () => {
    const result = computeScore({
      baseScore: 100,
      hintPenalty: 0,
      passThreshold: 80,
      hiddenPassed: false,
    });

    expect(result.passed).toBe(false);
  });
});
