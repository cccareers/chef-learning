import { json, type ActionFunctionArgs } from '@vercel/remix';
import { getTutorResponse } from '~/lib/.server/tutor';
import { convexMutation } from '~/lib/.server/learningConvex';
import { isLearningMvpEnabled } from '~/lib/flags/learning';

interface TutorBody {
  track: string;
  lessonSlug: string;
  prompt: string;
  sessionId?: string;
  attemptId?: string;
}

export async function action({ request }: ActionFunctionArgs) {
  if (!isLearningMvpEnabled()) {
    return json({ error: 'Learning mode is disabled.' }, { status: 404 });
  }

  const body = (await request.json()) as Partial<TutorBody>;

  if (!body.track || !body.lessonSlug || !body.prompt) {
    return json({ error: 'track, lessonSlug, and prompt are required' }, { status: 400 });
  }

  try {
    const response = await getTutorResponse({
      track: body.track,
      lessonSlug: body.lessonSlug,
      prompt: body.prompt,
    });

    if (response.hintTier && body.sessionId && body.attemptId) {
      await convexMutation<null>('hints:record', {
        sessionId: body.sessionId,
        attemptId: body.attemptId,
        tier: response.hintTier,
        penalty: response.penaltyApplied,
      });
    }

    return json(response);
  } catch (error) {
    return json({ error: (error as Error).message }, { status: 500 });
  }
}
