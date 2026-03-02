import { json, type LoaderFunctionArgs, type MetaFunction } from '@vercel/remix';
import { ClientOnly } from 'remix-utils/client-only';
import { useLoaderData } from '@remix-run/react';
import { Header } from '~/components/header/Header';
import { ChefAuthProvider } from '~/components/chat/ChefAuthWrapper';
import { UserProvider } from '~/components/UserProvider';
import { LearnWorkspace } from '~/components/learn/LearnWorkspace';
import { isLearningMvpEnabled } from '~/lib/flags/learning';
import { findNextLessonForTrack, loadLessonBundle } from '~/lib/learning/curriculum';

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (!data) {
    return [{ title: 'Learn | Chef' }];
  }

  return [{ title: `${data.lesson.metadata.title} | Learn` }];
};

export async function loader({ params }: LoaderFunctionArgs) {
  if (!isLearningMvpEnabled()) {
    throw new Response('Learning mode is disabled', { status: 404 });
  }

  const track = params.track;
  const lessonSlug = params.lesson;

  if (!track || !lessonSlug) {
    throw new Response('Missing track or lesson', { status: 400 });
  }

  try {
    const lesson = await loadLessonBundle(track, lessonSlug);
    const nextLesson = await findNextLessonForTrack(track, lessonSlug);
    const nextLessonPath = nextLesson ? `/learn/${encodeURIComponent(track)}/${encodeURIComponent(nextLesson.lessonSlug)}` : null;
    return json({ lesson, nextLessonPath });
  } catch (error) {
    throw new Response((error as Error).message, { status: 404 });
  }
}

export default function LearnRoute() {
  const { lesson, nextLessonPath } = useLoaderData<typeof loader>();

  return (
    <div className="flex size-full flex-col bg-bolt-elements-background-depth-1">
      <Header />
      <ClientOnly>
        {() => (
          <ChefAuthProvider redirectIfUnauthenticated={true}>
            <UserProvider>
              <LearnWorkspace lesson={lesson} nextLessonPath={nextLessonPath} />
            </UserProvider>
          </ChefAuthProvider>
        )}
      </ClientOnly>
    </div>
  );
}
