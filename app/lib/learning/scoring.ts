export interface ScoreInput {
  baseScore: number;
  hintPenalty: number;
  passThreshold: number;
  hiddenPassed: boolean;
}

export interface ScoreBreakdown {
  baseScore: number;
  hintPenalty: number;
  finalScore: number;
  passed: boolean;
}

function clampScore(score: number) {
  if (score < 0) {
    return 0;
  }

  if (score > 100) {
    return 100;
  }

  return Math.round(score);
}

export function computeScore({ baseScore, hintPenalty, passThreshold, hiddenPassed }: ScoreInput): ScoreBreakdown {
  const finalScore = clampScore(baseScore - hintPenalty);
  const passed = hiddenPassed && finalScore >= passThreshold;

  return {
    baseScore: clampScore(baseScore),
    hintPenalty: Math.max(0, Math.round(hintPenalty)),
    finalScore,
    passed,
  };
}
