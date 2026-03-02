import { json, type ActionFunctionArgs } from '@vercel/remix';
import { convexMutation } from '~/lib/.server/learningConvex';
import { runVisibleChecks } from '~/lib/.server/visibleChecks';
import { isLearningMvpEnabled } from '~/lib/flags/learning';
import type { LessonFileMap } from '~/lib/learning/types';

interface VisibleCheckBody {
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

  if (!header) {
    return undefined;
  }

  if (header.startsWith('Bearer ')) {
    return header.slice('Bearer '.length);
  }

  return undefined;
}

export async function action({ request }: ActionFunctionArgs) {
  if (!isLearningMvpEnabled()) {
    return json({ error: 'Learning mode is disabled.' }, { status: 404 });
  }

  const authToken = getAuthToken(request);
  const body = (await request.json()) as Partial<VisibleCheckBody>;

  if (!body.sessionId || !body.track || !body.lessonSlug || !body.lessonVersion || !isStringRecord(body.files)) {
    return json(
      {
        error: 'sessionId, track, lessonSlug, lessonVersion, and files are required.',
      },
      { status: 400 },
    );
  }

  const visibleResult = runVisibleChecks({
    track: body.track,
    lessonSlug: body.lessonSlug,
    files: body.files,
  });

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
      'attempts:recordVisibleResult',
      {
        sessionId: body.sessionId,
        attemptId,
        passed: visibleResult.passed,
        details: visibleResult,
      },
      authToken,
    );

    return json({
      attemptId,
      visibleResult,
    });
  } catch (error) {
    return json({ error: (error as Error).message }, { status: 500 });
  }
}
