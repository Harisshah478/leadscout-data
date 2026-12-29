import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // `npm run build` builds twice: the first pass is hashed for the CSP, the second ships.
  // Next puts the build ID in an inline script, so it must be the same in both passes.
  generateBuildId: async () => process.env.VERCEL_GIT_COMMIT_SHA ?? "local",
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    sri: { algorithm: "sha256" },
  },
};

export default nextConfig;
