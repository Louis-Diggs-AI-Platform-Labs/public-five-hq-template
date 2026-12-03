/** @type {import('next').NextConfig} */
const nextConfig = {
  // Make sure the demo vault and the docs ship with the serverless functions on Vercel.
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/icon.svg' }];
  },
  outputFileTracingIncludes: {
    '/**': ['./vault.example/**/*', './docs/**/*', './supabase/**/*'],
  },
};

export default nextConfig;
