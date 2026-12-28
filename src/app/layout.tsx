import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  themeColor: '#111827',
  colorScheme: 'light',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'تقوابار ایرانیان | سامانه صدور بارنامه',
  description: 'سامانه صدور و مدیریت بارنامه موسسه حمل و نقل تقوابار ایرانیان',
  openGraph: {
    title: 'تقوابار ایرانیان | سامانه صدور بارنامه',
    description: 'سامانه صدور و مدیریت بارنامه موسسه حمل و نقل تقوابار ایرانیان',
  },
  other: {
    'color-scheme': 'light only',
    'supported-color-schemes': 'light',
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'تقوابار',
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className="light [color-scheme:light]">
      <body className="bg-[#F7F8FA] text-slate-900 antialiased [color-scheme:light]">{children}</body>
    </html>
  );
}
