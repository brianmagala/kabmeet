import { fileURLToPath } from 'node:url';

// The app is served under /indabax (see README: ai.kab.ac.ug/indabax).
// The monorepo root is two levels up; setting it stops Next.js from guessing
// the workspace root when several lockfiles exist.
const nextConfig = {
  basePath: '/indabax',
  outputFileTracingRoot: fileURLToPath(new URL('../../', import.meta.url)),
};

export default nextConfig;
