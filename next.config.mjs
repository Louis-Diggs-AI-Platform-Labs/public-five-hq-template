/** @type {import('next').NextConfig} */
const nextConfig = {
  // Make sure the demo vault and the docs ship with the serverless functions on Vercel.
  // Security headers on every page and API response.
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Frame-Options', value: 'DENY' }, // can't be embedded in other sites (clickjacking)
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'microphone=(self), camera=(self), geolocation=(), payment=(), usb=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
        ],
      },
    ];
  },
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/icon.svg' }];
  },
  outputFileTracingIncludes: {
    '/**': ['./vault.example/**/*', './docs/**/*', './supabase/**/*'],
  },
};

export default nextConfig;
