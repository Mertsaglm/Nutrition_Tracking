import '@fontsource-variable/manrope'
import type { Metadata } from 'next'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ToastProvider } from '@/components/ui/Toast'
import './globals.css'

export const metadata: Metadata = {
  title: 'Beslenme Takip — Günlük ve haftalık beslenme takibi',
  description:
    'Örnek günlüğü dene, porsiyonları değiştir ve haftalık beslenme eğilimlerini keşfet.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <body>
        <ErrorBoundary>
          <ToastProvider>{children}</ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  )
}
