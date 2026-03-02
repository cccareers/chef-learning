import { useState, type FormEvent } from 'react';
import { Button } from '@ui/Button';

interface TutorPanelProps {
  track: string;
  lessonSlug: string;
  sessionId: string | null;
  attemptId: string | null;
}

interface TutorApiResult {
  answer?: string;
  error?: string;
  penaltyApplied?: number;
}

export function TutorPanel({ track, lessonSlug, sessionId, attemptId }: TutorPanelProps) {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('Ask for help any time.');
  const [isLoading, setIsLoading] = useState(false);

  async function askTutor(event: FormEvent) {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt) {
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ track, lessonSlug, prompt, sessionId, attemptId }),
      });

      const result = (await response.json()) as TutorApiResult;
      if (!response.ok) {
        setAnswer(result.error ?? 'Unable to get a tutor response.');
      } else {
        const penalty = typeof result.penaltyApplied === 'number' ? result.penaltyApplied : 0;
        const baseAnswer = result.answer ?? 'No response received.';
        setAnswer(penalty > 0 ? `${baseAnswer}\n\nHint penalty applied: -${penalty}` : baseAnswer);
      }
    } catch (_error) {
      setAnswer('Unable to reach tutor service.');
    } finally {
      setIsLoading(false);
    }
  }

  function useHint(tier: 1 | 2 | 3) {
    setQuestion(`Give me hint tier ${tier} for ${lessonSlug}`);
  }

  return (
    <section className="flex h-full min-h-0 flex-col rounded-lg border bg-bolt-elements-background-depth-2 p-3">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-content-primary">Tutor</h2>
        <div className="flex gap-1">
          <Button size="sm" variant="neutral" onClick={() => useHint(1)}>
            Hint 1
          </Button>
          <Button size="sm" variant="neutral" onClick={() => useHint(2)}>
            Hint 2
          </Button>
          <Button size="sm" variant="neutral" onClick={() => useHint(3)}>
            Hint 3
          </Button>
        </div>
      </div>

      <div className="mb-3 min-h-0 flex-1 overflow-y-auto rounded border bg-bolt-elements-background-depth-1 p-3 text-sm text-content-primary">
        {answer}
      </div>

      <form className="space-y-2" onSubmit={askTutor}>
        <textarea
          className="h-20 w-full resize-none rounded border bg-bolt-elements-background-depth-1 p-2 text-sm"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          placeholder="Ask for guidance, not full solutions..."
        />
        <Button type="submit" size="sm" disabled={isLoading || question.trim().length === 0}>
          {isLoading ? 'Thinking...' : 'Ask Tutor'}
        </Button>
      </form>
    </section>
  );
}
