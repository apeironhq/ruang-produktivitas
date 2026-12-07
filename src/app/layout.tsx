import type { Metadata, Viewport } from 'next'
import { ToastProvider } from '@/components/ui/Toast'
import { RegisterSW } from '@/components/pwa/RegisterSW'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Ruang Produktivitas', template: '%s — Ruang Produktivitas' },
  description: 'Satu ruang untuk mencatat kegiatan, merencanakan tujuan, belajar, dan memantau pencapaian.',
  robots: { index: false, follow: false },
  applicationName: 'Ruang Produktivitas',
  appleWebApp: { capable: true, title: 'Ruang', statusBarStyle: 'default' },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#023047',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <head>
        {/* Plus Jakarta Sans (variabel) disajikan dari server sendiri; subset latin di-preload. */}
        <link rel="preload" href="/fonts/plus-jakarta-sans-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <ToastProvider>{children}</ToastProvider>
        <RegisterSW />
      </body>
    </html>
  )
}
