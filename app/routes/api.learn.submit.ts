import { json, type ActionFunctionArgs } from '@vercel/remix';
import { convexMutation } from '~/lib/.server/learningConvex';
import { queueHiddenEvaluationJob } from '~/lib/.server/hiddenEvaluator';
import { isLearningMvpEnabled } from '~/lib/flags/learning';
import type { LessonFileMap } from '~/lib/learning/types';

interface SubmitBody {
  sessionId: string;
  track: string;
  lessonSlug: string;
  lessonVersion: string;
  files: LessonFileMap;
  attemptId?: string;
}

function isStringRecord(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== 'object') {
    return false;
  }

  return Object.values(value).every((entry) => typeof entry === 'string');
}

function getAuthToken(request: Request) {
  const header = request.headers.get('Authorization');

  if (header?.startsWith('Bearer ')) {
    return header.slice('Bearer '.length);
  }

  return undefined;
}

export async function action({ request }: ActionFunctionArgs) {
  if (!isLearningMvpEnabled()) {
    return json({ error: 'Learning mode is disabled.' }, { status: 404 });
  }

  const authToken = getAuthToken(request);
  const body = (await request.json()) as Partial<SubmitBody>;

  if (!body.sessionId || !body.track || !body.lessonSlug || !body.lessonVersion || !isStringRecord(body.files)) {
    return json({ error: 'sessionId, track, lessonSlug, lessonVersion, and files are required.' }, { status: 400 });
  }

  try {
    const attemptId =
      body.attemptId ??
      (await convexMutation<string>(
        'attempts:start',
        {
          sessionId: body.sessionId,
          track: body.track,
          lessonSlug: body.lessonSlug,
          lessonVersion: body.lessonVersion,
        },
        authToken,
      ));

    await convexMutation<null>(
      'attempts:markSubmitted',
      {
        sessionId: body.sessionId,
        attemptId,
      },
      authToken,
    );

    const jobId = await convexMutation<string>(
      'evaluations:enqueue',
      {
        sessionId: body.sessionId,
        attemptId,
        requestPayload: {
          track: body.track,
          lessonSlug: body.lessonSlug,
        },
      },
      authToken,
    );

    void queueHiddenEvaluationJob({
      authToken,
      sessionId: body.sessionId,
      attemptId,
      jobId,
      track: body.track,
      lessonSlug: body.lessonSlug,
      files: body.files,
    });

    return json({
      attemptId,
      jobId,
      status: 'queued',
    });
  } catch (error) {
    return json({ error: (error as Error).message }, { status: 500 });
  }
}
