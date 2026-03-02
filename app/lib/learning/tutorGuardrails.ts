export interface TutorGuardrailResult {
  safe: boolean;
  reason?: string;
  output: string;
}

const MAX_CODE_LINES = 5;

function countFenceCodeLines(text: string) {
  const fenceMatches = text.match(/```[\s\S]*?```/g) ?? [];
  return fenceMatches.reduce((total, fence) => {
    const cleaned = fence.replace(/```[a-zA-Z]*\n?/, '').replace(/```$/, '').trim();
    if (!cleaned) {
      return total;
    }
    return total + cleaned.split('\n').length;
  }, 0);
}

function includesDirectSolutionPatterns(text: string) {
  const lower = text.toLowerCase();
  return (
    lower.includes('here is the complete solution') ||
    lower.includes('full solution') ||
    lower.includes('replace your code with') ||
    lower.includes('complete implementation')
  );
}

function includesTodoCompletion(text: string) {
  return /TODO|FIXME/.test(text);
}

export function enforceTutorGuardrails(text: string): TutorGuardrailResult {
  if (includesDirectSolutionPatterns(text)) {
    return {
      safe: false,
      reason: 'direct-solution-pattern',
      output: 'I can\'t provide a full solution, but I can guide you step by step. What part have you tried already?',
    };
  }

  if (includesTodoCompletion(text)) {
    return {
      safe: false,
      reason: 'todo-completion-pattern',
      output: 'I can\'t complete TODOs for you, but I can help you reason through the next step.',
    };
  }

  const codeLines = countFenceCodeLines(text);
  if (codeLines > MAX_CODE_LINES) {
    return {
      safe: false,
      reason: 'code-too-long',
      output:
        'Let\'s keep examples small. Try writing one small line first, then share what error or output you get.',
    };
  }

  return {
    safe: true,
    output: text,
  };
}
