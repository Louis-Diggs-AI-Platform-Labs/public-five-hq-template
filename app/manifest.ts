// Lets phones and computers install F.I.V.E. HQ like an app (home-screen icon, full screen, shortcuts).
import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'F.I.V.E. HQ',
    short_name: 'F.I.V.E. HQ',
    description: 'Family · Innovation · Ventures · Enterprise — your home base, with K.I.N.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#bfe6ff',
    theme_color: '#8fd8ff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [
      { name: 'Talk to K.I.N.', url: '/?talk=1', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Family board', url: '/board', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Search', url: '/search', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
