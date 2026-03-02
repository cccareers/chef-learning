import vm from 'node:vm';
import ts from 'typescript';
import type { CheckAssertionResult, LessonFileMap, VisibleCheckOutcome } from '~/lib/learning/types';

interface VisibleCheckInput {
  track: string;
  lessonSlug: string;
  files: LessonFileMap;
}

interface LessonModule {
  [name: string]: unknown;
}

function formatValue(value: unknown) {
  if (typeof value === 'string') {
    return JSON.stringify(value);
  }

  if (typeof value === 'function') {
    return '[function]';
  }

  if (value === undefined) {
    return 'undefined';
  }

  return JSON.stringify(value);
}

function buildCheck(
  id: string,
  label: string,
  expected: unknown,
  actual: unknown,
  comparator: (actualValue: unknown) => boolean,
): CheckAssertionResult {
  const passed = comparator(actual);
  return {
    id,
    label,
    passed,
    expected: formatValue(expected),
    actual: formatValue(actual),
    message: passed ? 'Passed' : `Expected ${formatValue(expected)} but received ${formatValue(actual)}`,
  };
}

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

function evaluateIntroVariables(moduleExports: LessonModule): VisibleCheckOutcome {
  const checks: CheckAssertionResult[] = [
    buildCheck(
      'course-name',
      'courseName should equal "AI Tutor"',
      'AI Tutor',
      moduleExports.courseName,
      (value) => value === 'AI Tutor',
    ),
    buildCheck(
      'lesson-count',
      'lessonCount should equal 5',
      5,
      moduleExports.lessonCount,
      (value) => value === 5,
    ),
  ];

  return {
    passed: checks.every((check) => check.passed),
    checks,
  };
}

function evaluateFunctionsBasics(moduleExports: LessonModule): VisibleCheckOutcome {
  const candidate = moduleExports.addTwoNumbers;

  if (typeof candidate !== 'function') {
    const checks: CheckAssertionResult[] = [
      {
        id: 'add-two-numbers-export',
        label: 'addTwoNumbers should be exported as a function',
        passed: false,
        actual: formatValue(candidate),
        expected: '[function]',
        message: 'Expected addTwoNumbers to be a function export',
      },
    ];

    return { passed: false, checks };
  }

  const addTwoNumbers = candidate as (a: number, b: number) => number;

  const checks: CheckAssertionResult[] = [
    buildCheck('positive-addition', 'addTwoNumbers(2, 3) should equal 5', 5, addTwoNumbers(2, 3), (value) => value === 5),
    buildCheck(
      'negative-addition',
      'addTwoNumbers(-2, -3) should equal -5',
      -5,
      addTwoNumbers(-2, -3),
      (value) => value === -5,
    ),
  ];

  return {
    passed: checks.every((check) => check.passed),
    checks,
  };
}

export function runVisibleChecks({ track, lessonSlug, files }: VisibleCheckInput): VisibleCheckOutcome {
  const source = files['src/lesson.ts'];

  if (!source) {
    return {
      passed: false,
      checks: [
        {
          id: 'missing-file',
          label: 'lesson file should exist',
          passed: false,
          message: 'Missing src/lesson.ts in submitted files.',
        },
      ],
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
      checks: [
        {
          id: 'unsupported-lesson',
          label: 'lesson evaluator should exist',
          passed: false,
          message: `No visible evaluator configured for ${track}/${lessonSlug}.`,
        },
      ],
    };
  } catch (error) {
    return {
      passed: false,
      checks: [
        {
          id: 'runtime-or-compile-error',
          label: 'lesson code should compile and run',
          passed: false,
          message: `Unable to evaluate lesson code: ${(error as Error).message}`,
        },
      ],
    };
  }
}
