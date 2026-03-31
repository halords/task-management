/** @type {import('next').NextConfig} */
const nextConfig = {
  // If running via `npm run build:cap`, export static HTML to `www` for Capacitor
  ...(process.env.CAPACITOR_BUILD === 'true' && {
    output: 'export',
    distDir: 'www',
    images: {
      unoptimized: true, // Required for static export
    },
  }),
  // For standard Vercel deployments, Next.js defaults will apply (SSR enabled)
};

export default nextConfig;
