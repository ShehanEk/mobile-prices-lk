import type { CSSProperties } from 'react'
import { ViewTransition } from 'react'
import Link from 'next/link'

import { PhoneBack } from './components/PhoneArt'
import { SearchBox } from './components/SearchBox'
import { ShopProfiles } from './components/ShopProfiles'
import { SiteFooter, SiteHeader, WRAP } from './components/SiteChrome'
import { ArrowIcon } from './components/icons'
import { toDealItems, type DealItem } from '@/lib/deals'
import { siteJsonLd } from '@/lib/jsonld'
import { LAYOUTS, thumb, type Thumb } from '@/lib/phone-art'
import { flagshipCards, rupees, type FlagshipCard } from '@/lib/prices'
import { shopStats } from '@/lib/shop-stats'
import { BRAND_SLUGS, FLAGSHIPS, HERO_PHONE, TRACKED_SHOPS, brandFromSlug, phoneName } from '@/lib/site'
import { loadDeals, loadDirectory, loadSpecs } from '@/queries/phones'

export const revalidate = false

const H2 = 'm-0 text-[31px] font-bold leading-[1.1] tracking-[-0.025em] sm:text-[40px]'
const SUB = 'm-0 mt-2.5 text-[16px] leading-normal text-ink-3 sm:text-[17px]'

type Drawn<T> = T & { art: Thumb }

const DROP_TONES = [
  'bg-linear-165 from-blush to-[light-dark(#e3c6bd,#4a3231)]',
  'bg-linear-150 from-[#45406f] to-[#2c284d] text-white',
  'bg-linear-165 from-sage to-[light-dark(#c0d0c6,#2f4138)]',
  'bg-linear-165 from-silver to-[light-dark(#cdd1d8,#31344a)]',
]

/** `tall` is the first, biggest saving when there are four. */
function DropTile({ deal, tone, tall }: { deal: Drawn<DealItem>; tone: number; tall: boolean }) {
  const dark = tone === 1
  const wide = LAYOUTS[deal.art.back].w > 1000
  // A plain slab carries its number, so it stands clear of the edge that may crop a drawn phone.
  const plain = deal.art.back === 'plain'
  return (
    <Link
      href={`/${deal.brandSlug}/${deal.phoneId}`}
      className={`lift relative block overflow-hidden rounded-[28px] sm:rounded-[36px] ${DROP_TONES[tone]} ${tall ? 'h-[360px] sm:h-full' : 'h-[204px] sm:h-[332px]'}`}
    >
      <span
        className={`stand absolute block ${
          tall
            ? `top-[170px] w-[58%] sm:top-[186px] sm:w-[50%] min-[56.25rem]:top-[300px] min-[56.25rem]:w-[64%] xl:top-[240px] ${plain ? 'right-[7%]' : '-right-[10%]'}`
            : tone === 1
              ? `top-[30px] sm:top-[186px] sm:w-[42%] min-[56.25rem]:right-[5%] min-[56.25rem]:top-11 min-[56.25rem]:w-[38%] ${plain ? 'right-[5%] w-[32%]' : '-right-[8%] w-[38%]'}`
              : `top-[30px] sm:top-[186px] ${plain ? 'right-[5%] w-[32%] sm:right-[7%] sm:w-[42%]' : '-right-[9%] w-[38%] sm:-right-[8%] sm:w-[50%]'}`
        } ${wide ? 'mt-10' : ''}`}
      >
        <PhoneBack back={deal.art.back} label={deal.art.label} base={deal.art.base} />
      </span>
      <span className={`relative flex flex-col p-5 sm:p-[26px] ${tall || tone === 1 ? 'min-[56.25rem]:p-8' : ''}`}>
        <span className={`max-w-[62%] text-[18px] font-bold leading-[1.2] tracking-[-0.015em] sm:max-w-none ${tall ? 'min-[56.25rem]:text-[22px]' : tone === 1 ? 'min-[56.25rem]:max-w-[54%] min-[56.25rem]:text-[22px]' : ''}`}>
          {deal.brand} {deal.model}
        </span>
        <span className={`mt-0.5 text-[15px] ${dark ? 'text-feature-2' : 'text-ink-2'}`}>{deal.config}</span>
        <span className={`mt-2 whitespace-nowrap font-bold leading-[1.05] tracking-[-0.035em] sm:mt-3.5 ${tall ? 'text-[44px] sm:text-[30px] min-[56.25rem]:text-[52px]' : tone === 1 ? 'text-[32px] sm:text-[30px] min-[56.25rem]:text-[38px] xl:text-[44px]' : 'text-[32px] sm:text-[30px]'}`}>
          {rupees(deal.priceLkr)}
        </span>
        <span className={`mt-2 text-[15px] leading-[1.45] ${dark ? 'text-feature-2' : 'text-ink-2'}`}>
          <s>{rupees(deal.usualLkr)}</s> <strong className={`font-bold ${dark ? 'text-white' : 'text-ink'}`}>{deal.percent}% less</strong>
          <span className="block">{deal.shop}</span>
        </span>
      </span>
    </Link>
  )
}

/** Full-size px of the tallest plinth; the rest follow their price. */
const TALLEST = 256

function Plinth({ card, highest }: { card: Drawn<FlagshipCard>; highest: number }) {
  const style = { '--phone': LAYOUTS[card.art.back].w / 10, '--plinth': Math.round((TALLEST * card.priceLkr) / highest) } as CSSProperties
  return (
    <li className="min-w-0" style={style}>
      <Link href={`/${card.brandSlug}/${card.phoneId}`} className="lift block text-center">
        <span className="plinth-phone stand relative z-[1] mx-auto block">
          <PhoneBack back={card.art.back} label={card.art.label} base={card.art.base} />
        </span>
        <span className="plinth-top block" />
        <span className="plinth block px-1.5 pt-2.5">
          <ViewTransition name={`phone-${card.phoneId}`} share="morph" default="none">
            <span className="block truncate text-[14px] font-semibold leading-[1.2] tracking-[-0.01em]">{card.model}</span>
          </ViewTransition>
          <span className="block whitespace-nowrap text-[18px] font-extrabold leading-[1.3] tracking-[-0.02em]">{rupees(card.priceLkr)}</span>
        </span>
        <span className="block min-h-[58px] px-0.5 pt-3 text-[13px] leading-[1.35] text-ink-2">
          {card.esimOnly ? 'eSIM model, ' : ''}
          {card.esimOnly && card.shops === 0 ? 'out of stock' : card.shopsLabel}
          <span className="block">{card.configs}</span>
        </span>
      </Link>
    </li>
  )
}

export default async function HomePage() {
  const [directory, deals] = await Promise.all([loadDirectory(), loadDeals()])
  const phones = Object.values(directory).flat()
  const brands = BRAND_SLUGS.filter((s) => directory[s].length > 0)
  const cards = flagshipCards(phones, FLAGSHIPS)
  const drops = toDealItems(deals).slice(0, 4)
  const stats = shopStats(phones, TRACKED_SHOPS)

  // The colours each drawn phone comes in, from the same cached read its own page uses.
  const drawn = [...new Set([...cards, ...drops].map((p) => p.brandSlug))]
  const specs = Object.fromEntries(await Promise.all(drawn.map(async (s) => [s, await loadSpecs(s)] as const)))
  const draw = <T extends { brand: string; brandSlug: string; model: string }>(p: T): Drawn<T> => ({
    ...p,
    art: thumb(p.brand, p.model, specs[p.brandSlug][p.model]?.colours),
  })

  const flagships = cards.map(draw).sort((a, b) => a.priceLkr - b.priceLkr)
  const highest = Math.max(...flagships.map((f) => f.priceLkr))
  // Only a phone in stock can say "From Rs …" beside the search box.
  const inStock = cards.filter((c) => c.shops > 0)
  const heroCard = inStock.find((c) => c.model === HERO_PHONE) ?? inStock[0]
  const hero = heroCard && draw(heroCard)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd()).replace(/</g, '\\u003c') }} />
      <SiteHeader current="home" />

      <main className={WRAP}>
        <section className={`grid grid-cols-1 gap-3 sm:gap-4 ${hero ? 'lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)]' : ''}`}>
          <div className="flex flex-col justify-between gap-7 rounded-[28px] bg-silver px-5 pb-5 pt-8 sm:rounded-[40px] sm:p-14 lg:min-h-[624px]">
            <h1 className="m-0 text-[43px] font-bold leading-[1.02] tracking-[-0.035em] sm:text-[54px] xl:text-[68px]">Find the cheapest place to buy your next phone.</h1>
            <div>
              <p className="m-0 mb-6 max-w-[520px] text-[17px] leading-normal text-ink-2 sm:text-[19px]">
                Every price for the exact phone you want. Company warranty or shop warranty, always labelled.
              </p>
              <SearchBox large />
            </div>
          </div>
          {hero && (
            <Link
              href={`/${hero.brandSlug}/${hero.phoneId}`}
              className="lift relative block min-h-[332px] overflow-hidden rounded-[28px] bg-linear-160 from-sky to-[light-dark(#a9c5d8,#2c4555)] sm:min-h-[420px] sm:rounded-[40px]"
            >
              <span className="stand absolute left-[32%] top-[22px] block w-[66%] lg:left-[24%] lg:top-10 lg:w-[98%]">
                <PhoneBack back={hero.art.back} label={hero.art.label} base={hero.art.base} />
              </span>
              <span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 rounded-[26px] bg-card py-4 pl-[22px] pr-4">
                <span>
                  <span className="block text-[15px] font-semibold leading-[1.3]">{phoneName(hero)}</span>
                  <span className="block text-[26px] font-bold leading-[1.25] tracking-[-0.03em]">From {rupees(hero.priceLkr)}</span>
                </span>
                <span className="btn inline-flex h-12 w-12 flex-none items-center justify-center rounded-full">
                  <ArrowIcon size={22} />
                </span>
              </span>
            </Link>
          )}
        </section>

        <section id="brands" aria-labelledby="brands-title" className="scroll-mt-4 pt-6 sm:pt-10">
          <h2 id="brands-title" className="sr-only">
            Phones by brand
          </h2>
          <ul className="m-0 grid list-none grid-cols-4 gap-x-2 p-0 lg:grid-cols-8">
            {brands.map((s) => (
              <li key={s} className="min-w-0">
                <Link href={`/${s}`} className="chip flex min-h-[46px] items-center rounded-[18px] px-1.5 text-[16px] font-semibold tracking-[-0.02em] sm:min-h-14 sm:px-3 sm:text-[22px]">
                  <ViewTransition name={`brand-${s}`} share="morph" default="none">
                    <span>{brandFromSlug(s)}</span>
                  </ViewTransition>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {drops.length > 0 && (
          <section id="drops" aria-labelledby="drops-title" className="pt-[72px] sm:pt-[104px]">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2 sm:mb-8">
              <div>
                <h2 id="drops-title" className={H2}>
                  Price drops
                </h2>
                <p className={SUB}>Compared with each phone’s usual price over the last 30 days.</p>
              </div>
              <Link href="/deals" className="btn-quiet inline-flex min-h-11 items-center gap-1.5 rounded-full px-[18px] text-[15px] font-bold">
                See all {deals.length > 4 ? deals.length : ''} price drops <ArrowIcon />
              </Link>
            </div>
            <div className={drops.length === 4 ? 'drops-four' : 'grid gap-3 sm:grid-cols-2 sm:gap-4'}>
              {drops.map((d, i) => (
                <DropTile key={d.phoneId} deal={draw(d)} tone={i} tall={drops.length === 4 && i === 0} />
              ))}
            </div>
          </section>
        )}

        {flagships.length > 0 && (
          <section id="flagships" aria-labelledby="flagships-title" className="pt-[72px] sm:pt-[104px]">
            <h2 id="flagships-title" className={H2}>
              Latest flagships
            </h2>
            <p className={`${SUB} mb-6 sm:mb-8`}>Each at its lowest price today. The taller the plinth, the higher the price.</p>
            <ul
              className="plinths m-0 list-none rounded-[28px] bg-linear-to-b from-[light-dark(#d6d5e8,#232238)] to-lilac px-4 pb-5 pt-8 sm:rounded-[40px] sm:px-8 sm:pt-16"
              style={{ '--columns': flagships.map((f) => (LAYOUTS[f.art.back].w > 1000 ? 'minmax(0,1.6fr)' : 'minmax(0,1fr)')).join(' ') } as CSSProperties}
            >
              {flagships.map((f) => (
                <Plinth key={`${f.brand}|${f.model}`} card={f} highest={highest} />
              ))}
            </ul>
          </section>
        )}

        <ShopProfiles stats={stats} />
      </main>

      <SiteFooter />
    </>
  )
}
