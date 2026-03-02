import { ConvexHttpClient } from 'convex/browser';

function getConvexUrl() {
  const convexUrl = process.env.VITE_CONVEX_URL ?? process.env.CONVEX_URL;

  if (!convexUrl) {
    throw new Error('Missing CONVEX_URL or VITE_CONVEX_URL for learning API calls.');
  }

  return convexUrl;
}

export function createLearningConvexClient(authToken?: string) {
  const client = new ConvexHttpClient(getConvexUrl());

  if (authToken) {
    client.setAuth(authToken);
  }

  return client;
}

export async function convexMutation<TResult>(name: string, args: Record<string, unknown>, authToken?: string) {
  const client = createLearningConvexClient(authToken);
  return (await client.mutation(name as any, args as any)) as TResult;
}

export async function convexQuery<TResult>(name: string, args: Record<string, unknown>, authToken?: string) {
  const client = createLearningConvexClient(authToken);
  return (await client.query(name as any, args as any)) as TResult;
}
