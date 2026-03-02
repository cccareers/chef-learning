import { json, type LoaderFunctionArgs } from '@vercel/remix';
import { getEvaluationJobStatus } from '~/lib/.server/hiddenEvaluator';
import { isLearningMvpEnabled } from '~/lib/flags/learning';

function getAuthToken(request: Request) {
  const header = request.headers.get('Authorization');

  if (header?.startsWith('Bearer ')) {
    return header.slice('Bearer '.length);
  }

  return undefined;
}

export async function loader({ request, params }: LoaderFunctionArgs) {
  if (!isLearningMvpEnabled()) {
    return json({ error: 'Learning mode is disabled.' }, { status: 404 });
  }

  const authToken = getAuthToken(request);
  const sessionId = new URL(request.url).searchParams.get('sessionId');
  const jobId = params.jobId;

  if (!sessionId || !jobId) {
    return json({ error: 'sessionId and jobId are required.' }, { status: 400 });
  }

  try {
    const job = await getEvaluationJobStatus(sessionId, jobId, authToken);
    return json({ job });
  } catch (error) {
    return json({ error: (error as Error).message }, { status: 500 });
  }
}
