import type { Metadata } from 'next'
import Link from 'next/link'

import { DealsList } from '../components/Deals'
import { ThumbSprite } from '../components/PhoneArt'
import { Breadcrumb, SiteFooter, SiteHeader, WRAP } from '../components/SiteChrome'
import { toDealItems } from '@/lib/deals'
import { thumb } from '@/lib/phone-art'
import { SITE_NAME, canonical } from '@/lib/site'
import { loadDeals, loadSpecs } from '@/queries/phones'

/** Phones below their usual price. Rebuilt with the catalogue, after each nightly clear. */

export const revalidate = false

export const metadata: Metadata = {
  title: 'Phone price drops in Sri Lanka',
  description:
    'Phones selling below their usual price in Sri Lanka today, from local shops. Checked every night against each phone’s last 30 days.',
  alternates: { canonical: canonical('/deals') },
  openGraph: { title: `Phone price drops in Sri Lanka | ${SITE_NAME}`, url: canonical('/deals'), type: 'website' },
}

export default async function DealsPage() {
  const items = toDealItems(await loadDeals())
  const brands = [...new Set(items.map((d) => d.brandSlug))]
  const specs = Object.fromEntries(await Promise.all(brands.map(async (s) => [s, await loadSpecs(s)] as const)))
  const deals = items.map((d) => ({ ...d, art: thumb(d.brand, d.model, specs[d.brandSlug][d.model]?.colours) }))

  return (
    <>
      <SiteHeader current="deals" />
      <main className={`${WRAP} max-w-[1000px]`}>
        <Breadcrumb parent={{ href: '/', label: 'Home' }} here="Price drops" />
        <h1 className="m-0 mt-4 text-[36px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[52px]">Phone price drops in Sri Lanka</h1>
        <p className="m-0 mt-4 max-w-[64ch] text-[17px] leading-relaxed text-ink-2">
          Phones selling below their usual price right now. A phone makes this list when its cheapest in-stock price is at
          least 5% under its typical price over the last 30 days. Checked every night.
        </p>
        <ThumbSprite backs={deals.map((d) => d.art.back)} />
        <div className="mt-8">
          {deals.length > 0 ? (
            <DealsList deals={deals} />
          ) : (
            <p className="m-0 rounded-[28px] bg-silver px-6 py-5 text-[16px] leading-relaxed text-ink-2">
              No phone is more than 5% below its usual price today. Prices are checked every night, so look again tomorrow,
              or{' '}
              <Link href="/#brands" className="text-link underline underline-offset-2">
                browse by brand
              </Link>
              .
            </p>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  )
}
