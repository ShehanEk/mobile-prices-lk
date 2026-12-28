import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { OfferList } from '@/app/components/OfferList'
import { FinishStyles, PhoneHero } from '@/app/components/PhoneHero'
import { PriceChart } from '@/app/components/PriceChart'
import { Breadcrumb, SiteFooter, SiteHeader, WRAP } from '@/app/components/SiteChrome'
import { SpecsBlock } from '@/app/components/SpecsBlock'
import { VideoReviews } from '@/app/components/VideoReviews'
import { WarrantyTile } from '@/app/components/WarrantyTile'
import { productJsonLd } from '@/lib/jsonld'
import { finishes, phoneLook } from '@/lib/phone-art'
import { checkedLabel, configLabel, phoneDescription, priceRange, rupees } from '@/lib/prices'
import { SITE_NAME, canonical, phoneName } from '@/lib/site'
import { priceVerdict } from '@/lib/verdict'
import { findPhone, loadBrand, loadDirectory, loadPhoneHistory, loadReviews, loadSpecs } from '@/queries/phones'

/**
 * A page per phone configuration: /samsung/samsung-galaxy-s26-ultra-12gb-256gb.
 *
 * The cheapest price in stock leads, with its shop, its warranty and whether
 * today is a good day to buy: most visitors land here straight from a chat
 * answer. Then every price, the 90-day chart, the specs and any video reviews.
 */

export const revalidate = false

type Params = { params: Promise<{ brand: string; phoneId: string }> }

// Phones added after a deploy render on first request (dynamicParams is on); an unknown id still gets notFound().
export async function generateStaticParams() {
  const directory = await loadDirectory()
  return Object.entries(directory).flatMap(([brand, list]) => list.map((p) => ({ brand, phoneId: p.phoneId })))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { brand, phoneId } = await params
  const phone = await findPhone(brand, phoneId)
  if (!phone) return {}

  const name = `${phoneName(phone)} ${configLabel(phone)}`
  const path = `/${brand}/${phone.phoneId}`
  const { description, lead } = phoneDescription(name, phone)

  return {
    title: `${name} price in Sri Lanka`,
    description,
    alternates: { canonical: canonical(path) },
    openGraph: {
      title: `${name} price in Sri Lanka | ${SITE_NAME}`,
      description: lead[0].toUpperCase() + lead.slice(1),
      url: canonical(path),
      type: 'website',
    },
  }
}

export default async function PhonePage({ params }: Params) {
  const { brand, phoneId } = await params
  const phone = await findPhone(brand, phoneId)
  if (!phone) notFound()

  const [siblings, history, specs, reviews] = await Promise.all([loadBrand(brand), loadPhoneHistory(phone.phoneId), loadSpecs(brand), loadReviews(brand)])
  const configs = siblings
    .filter((p) => p.model === phone.model)
    .sort((a, b) => (a.ramGb ?? 0) - (b.ramGb ?? 0) || a.storageGb - b.storageGb || Number(a.esimOnly) - Number(b.esimOnly))
  const modelSpecs = specs[phone.model] ?? null
  const sold = finishes(phone.model, modelSpecs?.colours)
  const verdict = priceVerdict(history, phone.overall?.inStock ? phone.overall.priceLkr : null)
  const range = priceRange(phone.offers)
  const note = [
    `${phone.shops} ${phone.shops === 1 ? 'shop' : 'shops'}${range && range.low !== range.high ? `, ${rupees(range.low)} to ${rupees(range.high)}` : ''}.`,
    `Prices for any colour. Checked ${checkedLabel(phone.checkedAt)}.`,
  ].join(' ')
  const name = phoneName(phone)
  const path = `/${brand}/${phone.phoneId}`
  const product = productJsonLd(phone, `${name} ${configLabel(phone)}`, path)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: canonical('/') },
          { '@type': 'ListItem', position: 2, name: phone.brand, item: canonical(`/${brand}`) },
          { '@type': 'ListItem', position: 3, name, item: canonical(path) },
        ],
      },
      ...(product ? [product] : []),
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <SiteHeader current="brands" />

      <main className={WRAP}>
        <Breadcrumb parent={{ href: `/${brand}`, label: phone.brand }} here={phone.model} />

        <div className="finish sm:pt-2">
          <FinishStyles finishes={sold} />
          <PhoneHero phone={phone} configs={configs} look={phoneLook(phone.brand, phone.model)} finishes={sold} verdict={verdict} />
          <OfferList offers={phone.offers} note={note} />
        </div>

        <div id="history" className={`grid gap-3 pt-10 sm:gap-4 sm:pt-14 ${history.length > 1 ? 'lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]' : ''}`}>
          {history.length > 1 && <PriceChart points={history} verdict={verdict} />}
          <WarrantyTile phone={phone} />
        </div>

        <SpecsBlock brand={phone.brand} model={phone.model} specs={modelSpecs} />
        <VideoReviews reviews={reviews[phone.model] ?? []} />
      </main>

      <SiteFooter />
    </>
  )
}
