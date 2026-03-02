import { describe, expect, it } from 'vitest';
import { WORK_DIR } from 'chef-agent/constants';
import { filterFilesForLearning, normalizeVisibleFilesAllowlist } from './learningWorkspacePolicy';

describe('learning workspace policy utilities', () => {
  it('normalizes relative file paths to absolute workdir paths', () => {
    const allowlist = normalizeVisibleFilesAllowlist(['src/lesson.ts', '/project/src/other.ts']);
    expect(allowlist.has(`${WORK_DIR}/src/lesson.ts`)).toBe(true);
    expect(allowlist.has('/project/src/other.ts')).toBe(true);
  });

  it('filters file map down to allowlisted files only', () => {
    const files = {
      '/project/src/lesson.ts': { type: 'file', content: 'export const lesson = 1;' },
      '/project/src/secret.ts': { type: 'file', content: 'secret' },
      '/project/package.json': { type: 'file', content: '{}' },
    } as any;

    const filtered = filterFilesForLearning(files, new Set(['/project/src/lesson.ts']));

    expect(Object.keys(filtered)).toEqual(['/project/src/lesson.ts']);
  });
});
