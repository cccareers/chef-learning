import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@nanostores/react';
import { useConvex } from 'convex/react';
import { WORK_DIR } from 'chef-agent/constants';
import { Workbench } from '~/components/workbench/Workbench.client';
import { Loading } from '~/components/Loading';
import { TeamSelector } from '~/components/convex/TeamSelector';
import { selectedTeamSlugStore, setSelectedTeamSlug, useSelectedTeamSlug } from '~/lib/stores/convexTeams';
import { setPageLoadChatId } from '~/lib/stores/chatId';
import { useHomepageInitializeChat } from '~/lib/stores/startup/useInitializeChat';
import { useNewChatContainerSetup } from '~/lib/stores/startup/useContainerSetup';
import { useProjectInitializer } from '~/lib/stores/startup/useProjectInitializer';
import { useTeamsInitializer } from '~/lib/stores/startup/useTeamsInitializer';
import { ContainerBootState, useContainerBootState } from '~/lib/stores/containerBootState';
import { getConvexAuthToken, useConvexSessionIdOrNullOrLoading } from '~/lib/stores/sessionId';
import { workbenchStore } from '~/lib/stores/workbench.client';
import { learningWorkspacePolicyStore, normalizeVisibleFilesAllowlist } from '~/lib/stores/learningWorkspacePolicy';
import { webcontainer } from '~/lib/webcontainer';
import type { CheckAssertionResult, LessonBundle } from '~/lib/learning/types';
import { LessonPanel } from './LessonPanel';
import { TutorPanel } from './TutorPanel';
import { ChecksPanel } from './ChecksPanel';

interface LearnWorkspaceProps {
  lesson: LessonBundle;
  nextLessonPath: string | null;
}

export function LearnWorkspace({ lesson, nextLessonPath }: LearnWorkspaceProps) {
  const chatIdRef = useRef(crypto.randomUUID());
  const seededLessonKeyRef = useRef<string | null>(null);

  setPageLoadChatId(chatIdRef.current);

  const [chatInitialized, setChatInitialized] = useState(false);
  const [visibleStatus, setVisibleStatus] = useState<'idle' | 'running' | 'passed' | 'failed' | 'error'>('idle');
  const [submissionStatus, setSubmissionStatus] = useState<
    'idle' | 'submitting' | 'queued' | 'running' | 'passed' | 'failed' | 'error'
  >('idle');
  const [visibleChecks, setVisibleChecks] = useState<CheckAssertionResult[]>([]);
  const [hiddenFeedback, setHiddenFeedback] = useState<string>();
  const [attemptId, setAttemptId] = useState<string>();
  const [scoreBreakdown, setScoreBreakdown] = useState<{ baseScore: number; hintPenalty: number; finalScore: number }>();

  const convex = useConvex();
  const sessionId = useConvexSessionIdOrNullOrLoading();
  const workspaceFiles = useStore(workbenchStore.files);

  useTeamsInitializer();
  useProjectInitializer(chatIdRef.current);
  useNewChatContainerSetup();

  const initializeChat = useHomepageInitializeChat(chatIdRef.current, setChatInitialized);
  const selectedTeamSlug = useSelectedTeamSlug();
  const teamSlug = useStore(selectedTeamSlugStore);
  const bootState = useContainerBootState();
  const lessonVisibleFiles = useMemo(() => normalizeVisibleFilesAllowlist(lesson.metadata.workspace.visibleFiles), [lesson]);
  const defaultLessonFile = useMemo(() => lessonVisibleFiles.values().next().value as string | undefined, [lessonVisibleFiles]);

  useEffect(() => {
    workbenchStore.showWorkbench.set(true);
    learningWorkspacePolicyStore.set(lesson.metadata.workspace);
    return () => {
      workbenchStore.showWorkbench.set(false);
      learningWorkspacePolicyStore.set(null);
    };
  }, [lesson.metadata.workspace]);

  useEffect(() => {
    if (!selectedTeamSlug || chatInitialized) {
      return;
    }
    void initializeChat();
  }, [chatInitialized, initializeChat, selectedTeamSlug]);

  useEffect(() => {
    if (bootState.state < ContainerBootState.READY || !chatInitialized || !selectedTeamSlug) {
      return;
    }

    const lessonKey = `${lesson.metadata.track}/${lesson.metadata.lessonSlug}@${lesson.metadata.version}`;
    if (seededLessonKeyRef.current === lessonKey) {
      return;
    }

    let disposed = false;
    void (async () => {
      const wc = await webcontainer;

      for (const [relativePath, content] of Object.entries(lesson.starterFiles)) {
        if (disposed) {
          return;
        }

        const segments = relativePath.split('/');
        if (segments.length > 1) {
          const dir = segments.slice(0, -1).join('/');
          await wc.fs.mkdir(dir, { recursive: true });
        }

        await wc.fs.writeFile(relativePath, content);
      }

      seededLessonKeyRef.current = lessonKey;
      if (defaultLessonFile) {
        workbenchStore.setSelectedFile(defaultLessonFile as any);
      }
    })();

    return () => {
      disposed = true;
    };
  }, [
    bootState.state,
    chatInitialized,
    lesson.metadata.lessonSlug,
    lesson.metadata.track,
    lesson.metadata.version,
    lesson.starterFiles,
    selectedTeamSlug,
    defaultLessonFile,
  ]);

  useEffect(() => {
    if (submissionStatus !== 'passed' || !nextLessonPath) {
      return;
    }

    const timeout = window.setTimeout(() => {
      window.location.assign(nextLessonPath);
    }, 900);

    return () => {
      window.clearTimeout(timeout);
    };
  }, [nextLessonPath, submissionStatus]);

  function buildLessonFilesPayload() {
    const files: Record<string, string> = {};

    for (const [relativePath, starterContent] of Object.entries(lesson.starterFiles)) {
      const absolutePath = `${WORK_DIR}/${relativePath}`;
      const file = workspaceFiles[absolutePath as keyof typeof workspaceFiles];

      if (file?.type === 'file' && !file.isBinary) {
        files[relativePath] = file.content;
      } else {
        files[relativePath] = starterContent;
      }
    }

    return files;
  }

  async function runVisibleChecks() {
    if (!sessionId || sessionId === null) {
      setVisibleStatus('error');
      return;
    }

    setVisibleStatus('running');
    setHiddenFeedback(undefined);

    try {
      const authToken = getConvexAuthToken(convex);
      const response = await fetch('/api/learn/visible-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          sessionId,
          track: lesson.metadata.track,
          lessonSlug: lesson.metadata.lessonSlug,
          lessonVersion: lesson.metadata.version,
          attemptId,
          files: buildLessonFilesPayload(),
        }),
      });

      const result = (await response.json()) as {
        attemptId?: string;
        error?: string;
        visibleResult?: {
          passed: boolean;
          checks: CheckAssertionResult[];
        };
      };

      if (!response.ok || !result.visibleResult) {
        setVisibleStatus('error');
        setHiddenFeedback(result.error ?? 'Unable to run visible checks.');
        return;
      }

      if (result.attemptId) {
        setAttemptId(result.attemptId);
      }

      setVisibleChecks(result.visibleResult.checks);
      setVisibleStatus(result.visibleResult.passed ? 'passed' : 'failed');
    } catch (_error) {
      setVisibleStatus('error');
      setHiddenFeedback('Unable to run visible checks.');
    }
  }

  async function pollEvaluationJob(jobId: string, authToken?: string | null) {
    for (let poll = 0; poll < 40; poll += 1) {
      const response = await fetch(`/api/learn/evaluation/${jobId}?sessionId=${sessionId}`, {
        method: 'GET',
        headers: {
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
      });

      const result = (await response.json()) as {
        error?: string;
        job?: {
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
        };
      };

      if (!response.ok || !result.job) {
        setSubmissionStatus('error');
        setHiddenFeedback(result.error ?? 'Unable to poll evaluation status.');
        return;
      }

      setSubmissionStatus(result.job.status);

      if (result.job.status === 'passed' || result.job.status === 'failed' || result.job.status === 'error') {
        if (result.job.result?.feedback) {
          setHiddenFeedback(result.job.result.feedback);
        }

        if (result.job.result?.breakdown) {
          setScoreBreakdown(result.job.result.breakdown);
        } else if (typeof result.job.result?.score === 'number') {
          setScoreBreakdown({
            baseScore: result.job.result.score,
            hintPenalty: 0,
            finalScore: result.job.result.score,
          });
        }

        return;
      }

      await new Promise((resolve) => setTimeout(resolve, 1200));
    }

    setSubmissionStatus('error');
    setHiddenFeedback('Evaluation timed out. Please try submitting again.');
  }

  async function submitForEvaluation() {
    if (!sessionId || sessionId === null) {
      setSubmissionStatus('error');
      return;
    }

    setSubmissionStatus('submitting');
    setHiddenFeedback(undefined);
    setScoreBreakdown(undefined);

    try {
      const authToken = getConvexAuthToken(convex);
      const response = await fetch('/api/learn/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          sessionId,
          track: lesson.metadata.track,
          lessonSlug: lesson.metadata.lessonSlug,
          lessonVersion: lesson.metadata.version,
          attemptId,
          files: buildLessonFilesPayload(),
        }),
      });

      const result = (await response.json()) as {
        error?: string;
        attemptId?: string;
        jobId?: string;
      };

      if (!response.ok || !result.jobId) {
        setSubmissionStatus('error');
        setHiddenFeedback(result.error ?? 'Unable to submit evaluation.');
        return;
      }

      if (result.attemptId) {
        setAttemptId(result.attemptId);
      }

      setSubmissionStatus('queued');
      await pollEvaluationJob(result.jobId, authToken);
    } catch (_error) {
      setSubmissionStatus('error');
      setHiddenFeedback('Unable to submit evaluation.');
    }
  }

  const bootMessage = useMemo(() => {
    if (!selectedTeamSlug) return 'Select a team to start the workspace...';
    if (!chatInitialized) return 'Creating learning workspace...';
    if (bootState.state < ContainerBootState.READY) return 'Preparing web workspace...';
    return null;
  }, [bootState.state, chatInitialized, selectedTeamSlug]);

  if (bootMessage) {
    return (
      <div className="flex h-full flex-col gap-4 p-4">
        <div className="max-w-sm">
          <TeamSelector
            description="Select a Convex team for this lesson workspace"
            selectedTeamSlug={teamSlug}
            setSelectedTeamSlug={setSelectedTeamSlug}
            size="md"
          />
        </div>
        <Loading message={bootMessage} />
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 gap-3 p-3">
      <section className="flex w-[38%] min-w-[320px] flex-col gap-3">
        <div className="min-h-0 flex-[3]">
          <LessonPanel metadata={lesson.metadata} markdown={lesson.lessonMarkdown} />
        </div>
        <div className="flex min-h-0 flex-[2] flex-col gap-3">
          <ChecksPanel
            visibleStatus={visibleStatus}
            submissionStatus={submissionStatus}
            passThreshold={lesson.metadata.passThreshold}
            visibleChecks={visibleChecks}
            hiddenFeedback={hiddenFeedback}
            scoreBreakdown={scoreBreakdown}
            canSubmit={visibleStatus === 'passed' && !['submitting', 'queued', 'running'].includes(submissionStatus)}
            onRunChecks={() => void runVisibleChecks()}
            onSubmit={() => void submitForEvaluation()}
          />
          <div className="min-h-0 flex-1">
            <TutorPanel
              track={lesson.metadata.track}
              lessonSlug={lesson.metadata.lessonSlug}
              sessionId={sessionId ?? null}
              attemptId={attemptId ?? null}
            />
          </div>
        </div>
      </section>
      <section className="min-h-0 flex-1">
        <Workbench chatStarted={true} isStreaming={false} />
      </section>
    </div>
  );
}
