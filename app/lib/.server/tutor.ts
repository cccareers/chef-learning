import { loadLessonBundle } from '~/lib/learning/curriculum';
import { enforceTutorGuardrails } from '~/lib/learning/tutorGuardrails';

interface TutorRequest {
  track: string;
  lessonSlug: string;
  prompt: string;
}

export interface TutorResponse {
  answer: string;
  hintTier: 1 | 2 | 3 | null;
  penaltyApplied: number;
}

function getRequestedHintTier(prompt: string) {
  const match = prompt.match(/hint\s*tier\s*(1|2|3)/i);
  if (!match) {
    return null;
  }
  return Number(match[1]) as 1 | 2 | 3;
}

function buildGuidedResponse(prompt: string) {
  const cleanPrompt = prompt.trim();

  return [
    'Let\'s work this out together.',
    `You asked: "${cleanPrompt}"`,
    'Next step: identify the smallest change that moves your test result forward.',
    'Why this helps: small, testable changes make debugging faster and clearer.',
    'What did your latest test output say?',
  ].join('\n\n');
}

export async function getTutorResponse({ track, lessonSlug, prompt }: TutorRequest): Promise<TutorResponse> {
  const lesson = await loadLessonBundle(track, lessonSlug);
  const tier = getRequestedHintTier(prompt);

  let candidate: string;
  if (tier) {
    candidate = lesson.hints[tier - 1] ?? 'No hint available for that tier yet.';
  } else {
    candidate = buildGuidedResponse(prompt);
  }

  const guardrailResult = enforceTutorGuardrails(candidate);

  let penaltyApplied = 0;
  if (tier === 1) {
    penaltyApplied = lesson.metadata.hintPenalty.tier1;
  } else if (tier === 2) {
    penaltyApplied = lesson.metadata.hintPenalty.tier2;
  } else if (tier === 3) {
    penaltyApplied = lesson.metadata.hintPenalty.tier3;
  }

  return {
    answer: guardrailResult.output,
    hintTier: tier,
    penaltyApplied,
  };
}
