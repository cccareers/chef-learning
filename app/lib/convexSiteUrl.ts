export function getConvexSiteUrl() {
  const injectedConvexUrl =
    typeof window !== 'undefined' ? ((window as any).__CHEF_ENV?.CONVEX_URL as string | undefined) : undefined;
  const convexUrl =
    import.meta.env.VITE_CONVEX_URL ||
    injectedConvexUrl ||
    (typeof process !== 'undefined' ? process.env.VITE_CONVEX_URL || process.env.CONVEX_URL : undefined);

  let convexSiteUrl = import.meta.env.VITE_CONVEX_SITE_URL;
  if (!convexSiteUrl) {
    if (convexUrl?.endsWith('.convex.cloud')) {
      convexSiteUrl = convexUrl.replace('.convex.cloud', '.convex.site');
    }
  }
  if (!convexSiteUrl) {
    throw new Error('Unable to resolve Convex site URL. Set VITE_CONVEX_SITE_URL or CONVEX_URL/VITE_CONVEX_URL.');
  }
  return convexSiteUrl;
}
