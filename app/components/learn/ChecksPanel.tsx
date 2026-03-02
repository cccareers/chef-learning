import { Button } from '@ui/Button';
import type { CheckAssertionResult } from '~/lib/learning/types';

interface ScoreBreakdown {
  baseScore: number;
  hintPenalty: number;
  finalScore: number;
}

interface ChecksPanelProps {
  visibleStatus: string;
  submissionStatus: string;
  passThreshold: number;
  visibleChecks: CheckAssertionResult[];
  hiddenFeedback?: string;
  scoreBreakdown?: ScoreBreakdown;
  canSubmit: boolean;
  onRunChecks: () => void;
  onSubmit: () => void;
}

export function ChecksPanel({
  visibleStatus,
  submissionStatus,
  passThreshold,
  visibleChecks,
  hiddenFeedback,
  scoreBreakdown,
  canSubmit,
  onRunChecks,
  onSubmit,
}: ChecksPanelProps) {
  return (
    <section className="min-h-0 rounded-lg border bg-bolt-elements-background-depth-2 p-3">
      <h2 className="mb-2 text-sm font-semibold text-content-primary">Checks</h2>
      <div className="space-y-1 text-xs text-content-secondary">
        <p>Visible: {visibleStatus}</p>
        <p>Submission: {submissionStatus}</p>
        <p>Required to pass: {passThreshold}/100</p>
      </div>

      {visibleChecks.length > 0 ? (
        <ul className="mt-3 max-h-28 space-y-1 overflow-y-auto rounded border bg-bolt-elements-background-depth-1 p-2 text-xs">
          {visibleChecks.map((check) => (
            <li key={check.id} className={check.passed ? 'text-green-500' : 'text-red-500'}>
              {check.passed ? 'PASS' : 'FAIL'}: {check.label}
              {!check.passed ? ` (${check.message})` : ''}
            </li>
          ))}
        </ul>
      ) : null}

      {hiddenFeedback ? (
        <p className="mt-3 rounded border bg-bolt-elements-background-depth-1 p-2 text-xs text-content-secondary">
          {hiddenFeedback}
        </p>
      ) : null}

      {scoreBreakdown ? (
        <p className="mt-2 text-xs text-content-secondary">
          Score: {scoreBreakdown.finalScore}/100 (required {passThreshold}, base {scoreBreakdown.baseScore} - hints{' '}
          {scoreBreakdown.hintPenalty})
        </p>
      ) : null}

      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="neutral" onClick={onRunChecks}>
          Run Checks
        </Button>
        <Button size="sm" onClick={onSubmit} disabled={!canSubmit}>
          Submit
        </Button>
      </div>
    </section>
  );
}
