export type LessonDifficulty = 'beginner' | 'intermediate' | 'advanced';

export interface HintPenalty {
  tier1: number;
  tier2: number;
  tier3: number;
}

export interface LessonWorkspaceCapabilities {
  preview: boolean;
  database: boolean;
  terminal: boolean;
}

export interface LessonWorkspaceConfig {
  visibleFiles: string[];
  capabilities: LessonWorkspaceCapabilities;
}

export interface LessonMetadata {
  track: string;
  lessonSlug: string;
  version: string;
  title: string;
  difficulty: LessonDifficulty;
  estimatedMinutes: number;
  prerequisites: string[];
  learningObjectives: string[];
  passThreshold: number;
  hintPenalty: HintPenalty;
  workspace: LessonWorkspaceConfig;
}

export interface LessonBundle {
  metadata: LessonMetadata;
  lessonMarkdown: string;
  hints: string[];
  starterFiles: Record<string, string>;
  visibleTests: string;
  hiddenTests: string;
}

export type LessonFileMap = Record<string, string>;

export interface CheckAssertionResult {
  id: string;
  label: string;
  passed: boolean;
  expected?: string;
  actual?: string;
  message: string;
}

export interface VisibleCheckOutcome {
  passed: boolean;
  checks: CheckAssertionResult[];
}

export interface HiddenEvaluationOutcome {
  passed: boolean;
  checksRun: number;
  feedback: string;
}
