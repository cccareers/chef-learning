import { ChefAuthProvider } from './chat/ChefAuthWrapper';
import { useEffect } from 'react';
import { Toaster } from '~/components/ui/Toaster';
import { UserProvider } from '~/components/UserProvider';
import { Button } from '@ui/Button';
import { useAuth } from '@workos-inc/authkit-react';
import { useChefAuth } from './chat/ChefAuthWrapper';

const FIRST_LESSON_PATH = '/learn/js-ts/intro-variables';

export function Homepage() {
  return (
    <>
      <ChefAuthProvider redirectIfUnauthenticated={false}>
        <UserProvider>
          <HomepageGate />
        </UserProvider>
      </ChefAuthProvider>
      <Toaster />
    </>
  );
}

function HomepageGate() {
  const { signIn } = useAuth();
  const chefAuthState = useChefAuth();

  useEffect(() => {
    if (chefAuthState.kind === 'fullyLoggedIn') {
      window.location.href = FIRST_LESSON_PATH;
    }
  }, [chefAuthState.kind]);

  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="flex max-w-md flex-col items-center gap-6 text-center">
        <h1 className="font-display text-5xl font-semibold tracking-tight text-content-primary">Let's get cooking.</h1>
        <Button onClick={() => signIn()} disabled={chefAuthState.kind === 'loading'}>
          Sign in
        </Button>
      </div>
    </div>
  );
}
