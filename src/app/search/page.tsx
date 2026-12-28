import type { Metadata } from 'next'
import Link from 'next/link'

import { PhoneThumb, ThumbSprite } from '../components/PhoneArt'
import { SearchBox } from '../components/SearchBox'
import { SiteFooter, SiteHeader, WRAP } from '../components/SiteChrome'
import { thumb } from '@/lib/phone-art'
import { configLabel, rupees } from '@/lib/prices'
import { searchPhones } from '@/lib/search'
import { BRAND_SLUGS, brandFromSlug, canonical } from '@/lib/site'
import { loadDirectory, loadSpecs } from '@/queries/phones'

/**
 * Search results, rendered per request from the cached directory. Kept out of
 * the index: a results page for every string anyone types is thin duplicate
 * content, and the brand and phone pages rank for what people search for.
 */

const SHOWN = 50

type Props = { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }

async function readQuery(searchParams: Props['searchParams']): Promise<string> {
  const q = (await searchParams).q
  return (Array.isArray(q) ? q[0] : (q ?? '')).trim().slice(0, 100)
}

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const q = await readQuery(searchParams)
  return {
    title: q ? `“${q}” prices in Sri Lanka` : 'Search phones',
    robots: { index: false, follow: true },
    // Otherwise it inherits the layout's canonical and claims to be the home page.
    alternates: { canonical: canonical('/search') },
  }
}

export default async function SearchPage({ searchParams }: Props) {
  const q = await readQuery(searchParams)
  const directory = await loadDirectory()
  const results = q ? searchPhones(directory, q) : []
  const found = [...new Set(results.slice(0, SHOWN).map((p) => p.brandSlug))]
  const specs = Object.fromEntries(await Promise.all(found.map(async (s) => [s, await loadSpecs(s)] as const)))
  const shown = results.slice(0, SHOWN).map((p) => ({ ...p, art: thumb(p.brand, p.model, specs[p.brandSlug][p.model]?.colours) }))
  const brands = BRAND_SLUGS.filter((s) => directory[s].length > 0)

  return (
    <>
      <SiteHeader current="search" />
      <main className={`${WRAP} max-w-[1000px] pt-4 sm:pt-8`}>
        <h1 className="m-0 text-[36px] font-bold leading-[1.05] tracking-[-0.035em] [overflow-wrap:anywhere] sm:text-[52px]">
          {q ? `${results.length} ${results.length === 1 ? 'result' : 'results'} for “${q}”` : 'Search phones'}
        </h1>
        <div className="mb-8 mt-6">
          <SearchBox large defaultValue={q} />
        </div>

        {q && results.length === 0 && <p className="m-0 mb-5 text-[17px]">Nothing matches “{q}”. Try fewer words, or a model number on its own.</p>}

        {shown.length === 0 && (
          <section aria-labelledby="by-brand">
            <h2 id="by-brand" className="m-0 mb-2 text-[22px] font-bold tracking-[-0.02em]">
              Or browse by brand
            </h2>
            <ul className="m-0 grid list-none grid-cols-2 gap-x-2 p-0 sm:grid-cols-4">
              {brands.map((s) => (
                <li key={s}>
                  <Link href={`/${s}`} className="chip -mx-3 flex min-h-12 items-center rounded-[18px] px-3 text-[18px] font-semibold tracking-[-0.02em]">
                    {brandFromSlug(s)}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        {shown.length > 0 && (
          <section aria-label="Results">
            <ThumbSprite backs={shown.map((p) => p.art.back)} />
            <ul className="m-0 list-none overflow-hidden rounded-[28px] bg-card p-0 sm:rounded-[36px]">
              {shown.map((p) => (
                <li key={p.phoneId} className="border-b border-line-soft last:border-b-0">
                  <Link href={`/${p.brandSlug}/${p.phoneId}`} className="row flex items-center gap-4 px-5 py-4 sm:px-8">
                    <PhoneThumb art={p.art} className="h-16 w-9" />
                    <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                      <span className="flex min-w-0 flex-col">
                        <span className="text-[17px] font-bold leading-[1.3] tracking-[-0.015em]">
                          {p.brand} {p.model}
                        </span>
                        <span className="text-[15px] text-ink-2">
                          {configLabel(p)}, {p.shops} {p.shops === 1 ? 'shop' : 'shops'}
                        </span>
                      </span>
                      <span className="flex flex-col sm:items-end sm:text-right">
                        {p.overall ? (
                          <>
                            <span className={`whitespace-nowrap text-[22px] font-bold leading-[1.25] tracking-[-0.03em] ${p.overall.inStock ? '' : 'text-ink-3'}`}>
                              {rupees(p.overall.priceLkr)}
                            </span>
                            <span className="text-[14px] text-ink-2">
                              {p.overall.shop}
                              {p.overall.inStock ? '' : ', out of stock'}
                            </span>
                          </>
                        ) : (
                          <span className="text-[15px] text-ink-3">No price this week</span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {results.length > SHOWN && (
              <p className="m-0 mt-4 text-[15px] text-ink-3">
                Showing the first {SHOWN} of {results.length}. Add a word to narrow it down.
              </p>
            )}
          </section>
        )}
      </main>
      <SiteFooter />
    </>
  )
}
