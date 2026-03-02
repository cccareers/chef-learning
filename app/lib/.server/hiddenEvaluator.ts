import vm from 'node:vm';
import ts from 'typescript';
import { convexMutation, convexQuery } from '~/lib/.server/learningConvex';
import { loadLessonBundle } from '~/lib/learning/curriculum';
import { computeScore } from '~/lib/learning/scoring';
import type { HiddenEvaluationOutcome, LessonFileMap } from '~/lib/learning/types';

interface HiddenEvaluationInput {
  track: string;
  lessonSlug: string;
  files: LessonFileMap;
}

interface EvaluationWorkerInput {
  authToken?: string;
  sessionId: string;
  attemptId: string;
  jobId: string;
  track: string;
  lessonSlug: string;
  files: LessonFileMap;
}

interface LessonModule {
  [name: string]: unknown;
}

const inFlightJobs = new Set<string>();

function compileLessonModule(source: string): LessonModule {
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      target: ts.ScriptTarget.ES2020,
      module: ts.ModuleKind.CommonJS,
      strict: true,
    },
  }).outputText;

  const moduleContext: { exports: LessonModule } = { exports: {} };
  const sandbox = {
    module: moduleContext,
    exports: moduleContext.exports,
  };

  vm.createContext(sandbox);
  new vm.Script(transpiled, { filename: 'lesson.ts' }).runInContext(sandbox);

  return moduleContext.exports;
}

function evaluateIntroVariables(moduleExports: LessonModule): HiddenEvaluationOutcome {
  const courseNameValid = typeof moduleExports.courseName === 'string' && moduleExports.courseName.trim().length > 0;
  const lessonCountValid = Number.isInteger(moduleExports.lessonCount) && (moduleExports.lessonCount as number) > 0;

  const passed = courseNameValid && lessonCountValid;

  return {
    passed,
    checksRun: 2,
    feedback: passed
      ? 'Hidden checks passed.'
      : 'Hidden checks failed. Re-check value types and non-empty / positive constraints.',
  };
}

function evaluateFunctionsBasics(moduleExports: LessonModule): HiddenEvaluationOutcome {
  const candidate = moduleExports.addTwoNumbers;

  if (typeof candidate !== 'function') {
    return {
      passed: false,
      checksRun: 1,
      feedback: 'Hidden checks failed. Ensure addTwoNumbers is exported as a function.',
    };
  }

  const addTwoNumbers = candidate as (a: number, b: number) => number;
  const mixedSign = addTwoNumbers(10, -4) === 6;
  const decimals = addTwoNumbers(1.5, 2.5) === 4;

  const passed = mixedSign && decimals;

  return {
    passed,
    checksRun: 2,
    feedback: passed
      ? 'Hidden checks passed.'
      : 'Hidden checks failed. Re-check mixed-sign and decimal behavior.',
  };
}

export function runHiddenEvaluation({ track, lessonSlug, files }: HiddenEvaluationInput): HiddenEvaluationOutcome {
  const source = files['src/lesson.ts'];

  if (!source) {
    return {
      passed: false,
      checksRun: 1,
      feedback: 'Hidden checks failed. Missing src/lesson.ts in submitted files.',
    };
  }

  try {
    const moduleExports = compileLessonModule(source);

    if (track === 'js-ts' && lessonSlug === 'intro-variables') {
      return evaluateIntroVariables(moduleExports);
    }

    if (track === 'js-ts' && lessonSlug === 'functions-basics') {
      return evaluateFunctionsBasics(moduleExports);
    }

    return {
      passed: false,
      checksRun: 1,
      feedback: `Hidden checks are not configured for ${track}/${lessonSlug}.`,
    };
  } catch (_error) {
    return {
      passed: false,
      checksRun: 1,
      feedback: 'Hidden checks failed due to a compile/runtime error.',
    };
  }
}

export async function queueHiddenEvaluationJob(input: EvaluationWorkerInput) {
  if (inFlightJobs.has(input.jobId)) {
    return;
  }

  inFlightJobs.add(input.jobId);

  try {
    await convexMutation<null>(
      'evaluations:markRunning',
      {
        sessionId: input.sessionId,
        jobId: input.jobId,
      },
      input.authToken,
    );

    const evaluation = runHiddenEvaluation({
      track: input.track,
      lessonSlug: input.lessonSlug,
      files: input.files,
    });

    const lesson = await loadLessonBundle(input.track, input.lessonSlug);
    const attempt = await convexQuery<{
      hintPenalty: number;
    }>(
      'attempts:getById',
      {
        sessionId: input.sessionId,
        attemptId: input.attemptId,
      },
      input.authToken,
    );

    const scoreBreakdown = computeScore({
      baseScore: evaluation.passed ? 100 : 0,
      hintPenalty: attempt.hintPenalty,
      passThreshold: lesson.metadata.passThreshold,
      hiddenPassed: evaluation.passed,
    });

    const feedback = scoreBreakdown.passed
      ? 'Hidden checks passed.'
      : `${evaluation.feedback} Current score ${scoreBreakdown.finalScore}/${lesson.metadata.passThreshold}.`;

    await convexMutation<null>(
      'evaluations:complete',
      {
        sessionId: input.sessionId,
        jobId: input.jobId,
        passed: scoreBreakdown.passed,
        score: scoreBreakdown.finalScore,
        feedback,
        breakdown: {
          baseScore: scoreBreakdown.baseScore,
          hintPenalty: scoreBreakdown.hintPenalty,
          finalScore: scoreBreakdown.finalScore,
        },
      },
      input.authToken,
    );

    if (scoreBreakdown.passed) {
      await convexMutation<null>(
        'progress:upsertFromAttempt',
        {
          sessionId: input.sessionId,
          attemptId: input.attemptId,
        },
        input.authToken,
      );
    }
  } catch (error) {
    await convexMutation<null>(
      'evaluations:complete',
      {
        sessionId: input.sessionId,
        jobId: input.jobId,
        passed: false,
        score: 0,
        feedback: `Evaluation error: ${(error as Error).message}`,
      },
      input.authToken,
    ).catch(() => undefined);
  } finally {
    inFlightJobs.delete(input.jobId);
  }
}

export async function getEvaluationJobStatus(sessionId: string, jobId: string, authToken?: string) {
  return await convexQuery<{
    status: 'queued' | 'running' | 'passed' | 'failed' | 'error';
    result?: {
      score?: number;
      feedback?: string;
      breakdown?: {
        baseScore: number;
        hintPenalty: number;
        finalScore: number;
      };
    };
  }>(
    'evaluations:get',
    {
      sessionId,
      jobId,
    },
    authToken,
  );
}
