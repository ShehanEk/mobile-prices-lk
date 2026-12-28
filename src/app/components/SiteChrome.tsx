import { ViewTransition } from 'react'
import Link from 'next/link'

import { TRACKED_SHOPS } from '@/lib/site'
import { loadDeals } from '@/queries/phones'
import { ChevronIcon, OutIcon, SearchIcon } from './icons'
import { SearchBox } from './SearchBox'

/**
 * Header and footer shared by every page, Showroom (decisions, 2026-12-28).
 *
 * Nav: Brands, then Price drops once a phone qualifies, then search: a box
 * from 900px, an icon that opens /search below it. No Shops link (decisions,
 * 2026-10-25); the footer names the shops instead.
 */

type NavKey = 'home' | 'brands' | 'deals' | 'search'

/** The width and side padding every page section shares. */
export const WRAP = 'mx-auto w-full max-w-[1328px] px-4 sm:px-6'

/** The wordmark: a phone standing on a plinth, then "mobileprices.lk". */
export function Wordmark() {
  return (
    <Link href="/" aria-label="MobilePrices.lk home" className="mr-auto inline-flex min-h-11 items-center gap-[7px] text-[17px] font-bold tracking-[-0.02em] sm:gap-2.5 sm:text-[20px]">
      <svg aria-hidden width="20" height="28" viewBox="0 0 20 28" className="flex-none">
        <rect x="4.5" y="1" width="11" height="20" rx="3" className="fill-accent" />
        <circle cx="7.8" cy="4.6" r="1.3" className="fill-on-accent" />
        <circle cx="7.8" cy="8.3" r="1.3" className="fill-on-accent" />
        <rect y="23" width="20" height="4" rx="1.5" fill="#a9a6cc" />
      </svg>
      mobileprices.lk
    </Link>
  )
}

export async function SiteHeader({ current }: { current?: NavKey }) {
  // Price drops appear once a phone qualifies.
  const hasDeals = (await loadDeals()).length > 0
  const links: { key: NavKey; href: string; label: string }[] = [
    { key: 'brands', href: '/#brands', label: 'Brands' },
    ...(hasDeals ? [{ key: 'deals' as const, href: '/deals', label: 'Price drops' }] : []),
  ]

  return (
    <ViewTransition name="site-header">
      <header className={`${WRAP} flex h-16 items-center sm:h-20`}>
        <Wordmark />
        <nav aria-label="Main" className="flex">
          {links.map((l) => (
            <Link
              key={l.key}
              href={l.href}
              aria-current={current === l.key ? 'page' : undefined}
              className="chip inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-[9px] text-[15px] font-semibold max-[374px]:px-1.5 max-[374px]:text-[14px] aria-[current]:underline aria-[current]:decoration-2 aria-[current]:underline-offset-[6px] sm:px-3.5 sm:text-[16px]"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-3 hidden w-[260px] min-[900px]:block">
          <SearchBox />
        </div>
        <Link
          href="/search"
          aria-label="Search phones"
          aria-current={current === 'search' ? 'page' : undefined}
          className="chip -mr-2 inline-flex h-11 w-11 items-center justify-center rounded-full min-[900px]:hidden"
        >
          <SearchIcon size={22} />
        </Link>
      </header>
    </ViewTransition>
  )
}

/** "Samsung › Galaxy S26 Ultra". The last item is this page. */
export function Breadcrumb({ parent, here }: { parent: { href: string; label: string }; here: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[15px] text-ink-3">
      <Link href={parent.href} className="inline-flex min-h-11 items-center font-semibold text-ink hover:text-link">
        {parent.label}
      </Link>
      <ChevronIcon size={16} />
      <span aria-current="page" className="truncate">
        {here}
      </span>
    </nav>
  )
}

export function SiteFooter() {
  return (
    <footer className={`${WRAP} pb-10 pt-[72px] sm:pt-24`}>
      <div className="flex flex-col items-start justify-between gap-5 border-t border-line pt-7 md:flex-row md:items-end md:gap-8">
        <div className="max-w-[640px]">
          <p className="m-0 text-[18px] font-bold tracking-[-0.02em]">mobileprices.lk</p>
          <p className="m-0 mt-2 text-[15px] leading-normal text-ink-3">
            Prices are each shop’s own, checked nightly (a few shops weekly). Confirm with the shop before you buy.
          </p>
          <p className="m-0 mt-2 text-[14px] leading-normal text-ink-3">Prices from {TRACKED_SHOPS.join(' · ')}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 text-[15px] font-semibold">
          <Link href="/privacy" className="inline-flex min-h-11 items-center hover:text-link">
            Privacy
          </Link>
          <a href="https://pcprice.lk" className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap hover:text-link">
            PC parts: PCPrice.lk <OutIcon />
          </a>
        </nav>
      </div>
    </footer>
  )
}
