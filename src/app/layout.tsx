import type { Metadata, Viewport } from 'next'
import { ViewTransition, type ReactNode } from 'react'
import { Red_Hat_Display } from 'next/font/google'
import './globals.css'

import { SITE_NAME, SITE_URL } from '@/lib/site'
import { Analytics } from './components/Analytics'

/** One face for everything, headings and text (Showroom, decisions 2026-12-28). */
const redHat = Red_Hat_Display({ subsets: ['latin'], variable: '--font-red-hat', display: 'swap' })

/** Pages stay cached until /api/revalidate clears `catalog`, after GitHub's nightly normalize run. */
export const revalidate = false

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — phone prices in Sri Lanka`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Compare phone prices across Sri Lankan shops. Every price says whether it comes with company warranty or shop warranty. Updated every night.',
  applicationName: SITE_NAME,
  alternates: { canonical: '/' },
  openGraph: { siteName: SITE_NAME, locale: 'en_LK', type: 'website', url: SITE_URL },
  twitter: { card: 'summary_large_image' },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 },
  },
  category: 'shopping',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8fa' },
    { media: '(prefers-color-scheme: dark)', color: '#12131c' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-LK" className={`${redHat.variable} h-full`}>
      <body className="min-h-full font-sans antialiased">
        {/* Every navigation crossfades the page; named parts morph (globals.css, "Page transitions"). */}
        <ViewTransition default="page">{children}</ViewTransition>
        <Analytics />
      </body>
    </html>
  )
}
