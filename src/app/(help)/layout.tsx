import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'

import { fontVariables } from '@/app/fonts'
import { getServerSideURL } from '@/utilities/getURL'

import '../(frontend)/globals.css'

/**
 * Root layout for unlisted pages where visitors type personal details:
 * no analytics, session tools or cookies, so there is no consent banner either.
 */
export default function HelpLayout({ children }: { children: ReactNode }) {
  return (
    <html className={`${fontVariables} dark`} lang="en" data-theme="dark">
      <body>{children}</body>
    </html>
  )
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  robots: { index: false, follow: false, nocache: true, noimageindex: true },
  icons: { icon: ['/favicon.ico', '/favicon.svg'], apple: '/apple-touch-icon.png' },
}
