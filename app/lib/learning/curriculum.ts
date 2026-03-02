import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { HintPenalty, LessonBundle, LessonDifficulty, LessonMetadata } from './types';

const CURRICULUM_ROOT = path.resolve(process.cwd(), 'curriculum');

const ALLOWED_DIFFICULTIES: LessonDifficulty[] = ['beginner', 'intermediate', 'advanced'];

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function parseHintPenalty(value: unknown): HintPenalty {
  if (!isObject(value)) {
    throw new Error('metadata.hintPenalty must be an object');
  }

  const tier1 = value.tier1;
  const tier2 = value.tier2;
  const tier3 = value.tier3;

  if (typeof tier1 !== 'number' || typeof tier2 !== 'number' || typeof tier3 !== 'number') {
    throw new Error('metadata.hintPenalty tiers must be numbers');
  }

  return { tier1, tier2, tier3 };
}

export function parseLessonMetadata(raw: unknown): LessonMetadata {
  if (!isObject(raw)) {
    throw new Error('metadata must be an object');
  }

  const {
    track,
    lessonSlug,
    version,
    title,
    difficulty,
    estimatedMinutes,
    prerequisites,
    learningObjectives,
    passThreshold,
    hintPenalty,
  } = raw;

  if (typeof track !== 'string') throw new Error('metadata.track must be a string');
  if (typeof lessonSlug !== 'string') throw new Error('metadata.lessonSlug must be a string');
  if (typeof version !== 'string') throw new Error('metadata.version must be a string');
  if (typeof title !== 'string') throw new Error('metadata.title must be a string');
  if (!ALLOWED_DIFFICULTIES.includes(difficulty as LessonDifficulty)) {
    throw new Error("metadata.difficulty must be one of 'beginner' | 'intermediate' | 'advanced'");
  }
  if (typeof estimatedMinutes !== 'number') throw new Error('metadata.estimatedMinutes must be a number');
  if (!isStringArray(prerequisites)) throw new Error('metadata.prerequisites must be a string[]');
  if (!isStringArray(learningObjectives)) throw new Error('metadata.learningObjectives must be a string[]');
  if (typeof passThreshold !== 'number') throw new Error('metadata.passThreshold must be a number');

  return {
    track,
    lessonSlug,
    version,
    title,
    difficulty: difficulty as LessonDifficulty,
    estimatedMinutes,
    prerequisites,
    learningObjectives,
    passThreshold,
    hintPenalty: parseHintPenalty(hintPenalty),
  };
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  const content = await fs.readFile(filePath, 'utf8');
  return JSON.parse(content) as T;
}

async function readStarterFiles(root: string): Promise<Record<string, string>> {
  const result: Record<string, string> = {};

  async function walk(currentDir: string) {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);

      if (entry.isDirectory()) {
        await walk(fullPath);
        continue;
      }

      const relativePath = path.relative(root, fullPath).replaceAll(path.sep, '/');
      result[relativePath] = await fs.readFile(fullPath, 'utf8');
    }
  }

  await walk(root);
  return result;
}

export function getLessonDirectory(track: string, lessonSlug: string) {
  return path.join(CURRICULUM_ROOT, track, lessonSlug);
}

export async function loadLessonBundle(track: string, lessonSlug: string): Promise<LessonBundle> {
  const lessonDir = getLessonDirectory(track, lessonSlug);
  const metadataPath = path.join(lessonDir, 'metadata.json');
  const lessonPath = path.join(lessonDir, 'lesson.md');
  const hintsPath = path.join(lessonDir, 'hints.json');
  const starterPath = path.join(lessonDir, 'starter');
  const visibleTestsPath = path.join(lessonDir, 'tests', 'visible.test.ts');
  const hiddenTestsPath = path.join(lessonDir, 'tests', 'hidden.test.ts');

  const rawMetadata = await readJsonFile<unknown>(metadataPath);
  const metadata = parseLessonMetadata(rawMetadata);

  if (metadata.track !== track) {
    throw new Error(`metadata.track mismatch: expected '${track}' but found '${metadata.track}'`);
  }

  if (metadata.lessonSlug !== lessonSlug) {
    throw new Error(`metadata.lessonSlug mismatch: expected '${lessonSlug}' but found '${metadata.lessonSlug}'`);
  }

  const [lessonMarkdown, rawHints, starterFiles, visibleTests, hiddenTests] = await Promise.all([
    fs.readFile(lessonPath, 'utf8'),
    readJsonFile<unknown>(hintsPath),
    readStarterFiles(starterPath),
    fs.readFile(visibleTestsPath, 'utf8'),
    fs.readFile(hiddenTestsPath, 'utf8'),
  ]);

  if (!isStringArray(rawHints)) {
    throw new Error('hints.json must be a string[]');
  }

  return {
    metadata,
    lessonMarkdown,
    hints: rawHints,
    starterFiles,
    visibleTests,
    hiddenTests,
  };
}

export async function listLessonsForTrack(track: string) {
  const trackDir = path.join(CURRICULUM_ROOT, track);
  const entries = await fs.readdir(trackDir, { withFileTypes: true });
  const lessons: LessonMetadata[] = [];

  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const metadataPath = path.join(trackDir, entry.name, 'metadata.json');
    try {
      const rawMetadata = await readJsonFile<unknown>(metadataPath);
      lessons.push(parseLessonMetadata(rawMetadata));
    } catch (error) {
      throw new Error(`Failed to load metadata for '${entry.name}': ${(error as Error).message}`);
    }
  }

  return lessons.sort((a, b) => a.title.localeCompare(b.title));
}

export async function validateCurriculumStructure() {
  const trackEntries = await fs.readdir(CURRICULUM_ROOT, { withFileTypes: true });

  for (const trackEntry of trackEntries) {
    if (!trackEntry.isDirectory()) {
      continue;
    }

    await listLessonsForTrack(trackEntry.name);
  }
}
