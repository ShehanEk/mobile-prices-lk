import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ViewTransition } from 'react'

import { BrandList, type BrandRow } from '@/app/components/BrandList'
import { PhoneBack, ThumbSprite } from '@/app/components/PhoneArt'
import { SiteFooter, SiteHeader, WRAP } from '@/app/components/SiteChrome'
import { thumb } from '@/lib/phone-art'
import { rupees, type PhoneSummary } from '@/lib/prices'
import { BRAND_SLUGS, SITE_NAME, TRACKED_SHOPS, brandFromSlug, canonical, phoneName } from '@/lib/site'
import { loadBrand, loadDirectory, loadSpecs } from '@/queries/phones'

/**
 * One list page per brand: /samsung, /apple. These exist to be found ("samsung
 * phone price sri lanka") and are the crawl path to every phone page.
 */

export const revalidate = false

type Params = { params: Promise<{ brand: string }> }

// A brand that gains its first phone after a deploy renders on first request (dynamicParams is on).
export async function generateStaticParams() {
  const directory = await loadDirectory()
  return BRAND_SLUGS.filter((s) => directory[s].length > 0).map((brand) => ({ brand }))
}

/** The meta description, also the line under the page heading. */
function brandDescription(brand: string, phones: PhoneSummary[]): string {
  const inStock = phones.filter((p) => p.overall?.inStock)
  const from = inStock.length ? Math.min(...inStock.map((p) => p.overall!.priceLkr)) : null
  return from !== null
    ? `Compare ${inStock.length} ${brand} phones in stock in Sri Lanka, from ${rupees(from)}. Every price labelled company or shop warranty, updated daily.`
    : `${brand} phone prices from Sri Lankan shops, updated daily.`
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const slug = (await params).brand
  const brand = brandFromSlug(slug)
  if (!brand) return {}

  const title = `${brand} phone prices in Sri Lanka`
  const description = brandDescription(brand, await loadBrand(slug))

  return {
    title,
    description,
    alternates: { canonical: canonical(`/${slug}`) },
    openGraph: { title: `${title} | ${SITE_NAME}`, description, url: canonical(`/${slug}`), type: 'website' },
  }
}

export default async function BrandPage({ params }: Params) {
  const slug = (await params).brand
  const brand = brandFromSlug(slug)
  if (!brand) notFound()

  const [directory, specs] = await Promise.all([loadDirectory(), loadSpecs(slug)])
  const phones = directory[slug]
  const brands = BRAND_SLUGS.filter((s) => directory[s].length > 0)
  const listed = new Set(phones.flatMap((p) => p.offers.map((o) => o.shop)))
  const shops = TRACKED_SHOPS.filter((s) => listed.has(s))

  const rows: BrandRow[] = phones.map((p) => ({
    phoneId: p.phoneId,
    href: `/${slug}/${p.phoneId}`,
    model: p.model,
    ramGb: p.ramGb,
    storageGb: p.storageGb,
    esimOnly: p.esimOnly,
    art: thumb(brand, p.model, specs[p.model]?.colours),
    offers: p.offers.map((o) => ({
      shop: o.shop,
      warranty: o.warranty,
      priceLkr: o.priceLkr,
      inStock: o.inStock,
      stale: o.stale,
      seenAt: o.seenAt,
    })),
  }))

  // The heading's three phones: the dearest models in stock, one of each, drawn ones first.
  const shown = phones
    .filter((p) => p.overall?.inStock)
    .sort((a, b) => b.overall!.priceLkr - a.overall!.priceLkr)
    .filter((p, i, all) => all.findIndex((q) => q.model === p.model) === i)
    .map((p) => thumb(brand, p.model, specs[p.model]?.colours))
    // Folding phones are too wide to stand in the row.
    .filter((art) => art.back !== 'fold')
    .sort((a, b) => Number(a.back === 'plain') - Number(b.back === 'plain'))
    .slice(0, 3)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical('/') },
          { '@type': 'ListItem', position: 2, name: brand, item: canonical(`/${slug}`) },
        ],
      },
      {
        '@type': 'ItemList',
        name: `${brand} phones available in Sri Lanka`,
        numberOfItems: phones.length,
        itemListElement: phones.slice(0, 100).map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: phoneName(p),
          url: canonical(`/${slug}/${p.phoneId}`),
        })),
      },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader current="brands" />

      <main className={WRAP}>
        <nav aria-label="Brands" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {brands.map((s) => (
            <Link
              key={s}
              href={`/${s}`}
              aria-current={s === slug ? 'page' : undefined}
              className={`inline-flex min-h-11 flex-none items-center rounded-full px-4 text-[15px] font-semibold ${s === slug ? 'bg-ink text-paper' : 'chip'}`}
            >
              {brandFromSlug(s)}
            </Link>
          ))}
        </nav>

        <section className="relative mt-3 overflow-hidden rounded-[28px] bg-silver px-5 py-8 sm:rounded-[40px] sm:p-14 lg:min-h-[340px]">
          <div className="relative flex flex-col gap-4 lg:max-w-[58%]">
            <h1 className="m-0 font-bold">
              <ViewTransition name={`brand-${slug}`} share="morph" default="none">
                <span className="block w-fit text-[52px] leading-none tracking-[-0.045em] sm:text-[80px]">{brand}</span>
              </ViewTransition>{' '}
              <span className="mt-2 block text-[20px] leading-tight tracking-[-0.02em] sm:text-[24px]">phone prices in Sri Lanka</span>
            </h1>
            <p className="m-0 max-w-[60ch] text-[16px] leading-normal text-ink-2 sm:text-[17px]">{brandDescription(brand, phones)}</p>
          </div>
          <div aria-hidden className="absolute right-14 top-14 hidden items-start gap-5 lg:flex">
            {shown.map((art, i) => (
              <div key={i} className="w-[150px]" style={{ marginTop: i * 36 }}>
                <PhoneBack back={art.back} label={art.label} base={art.base} />
              </div>
            ))}
          </div>
        </section>

        <ThumbSprite backs={rows.map((r) => r.art.back)} />
        <div className="pt-8 sm:pt-12">
          <BrandList rows={rows} shops={shops} />
        </div>
      </main>

      <SiteFooter />
    </>
  )
}
