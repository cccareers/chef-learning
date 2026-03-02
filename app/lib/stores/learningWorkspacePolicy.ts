import { atom } from 'nanostores';
import { WORK_DIR } from 'chef-agent/constants';
import type { FileMap } from 'chef-agent/types';
import type { LessonWorkspaceConfig } from '~/lib/learning/types';

export const learningWorkspacePolicyStore = atom<LessonWorkspaceConfig | null>(null);

export function normalizeVisibleFilesAllowlist(visibleFiles: string[]): Set<string> {
  const normalized = new Set<string>();
  for (const filePath of visibleFiles) {
    const trimmed = filePath.trim();
    if (!trimmed) {
      continue;
    }
    if (trimmed.startsWith('/')) {
      normalized.add(trimmed);
      continue;
    }
    normalized.add(`${WORK_DIR}/${trimmed}`);
  }
  return normalized;
}

export function filterFilesForLearning(files: FileMap | undefined, visibleFilesAllowlist: Set<string>): FileMap {
  if (!files) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(files).filter(([filePath]) => visibleFilesAllowlist.has(filePath)),
  ) as unknown as FileMap;
}
