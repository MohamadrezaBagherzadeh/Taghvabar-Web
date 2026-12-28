import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'تقوابار ایرانیان | سامانه صدور بارنامه',
    short_name: 'تقوابار',
    description: 'سامانه صدور و مدیریت بارنامه موسسه حمل و نقل تقوابار ایرانیان',
    start_url: '/',
    scope: '/',
    dir: 'rtl',
    lang: 'fa',
    display: 'standalone',
    background_color: '#F7F8FA',
    theme_color: '#111827',
    icons: [
      {
        src: '/pwa-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/pwa-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
