'use client'

import Link from 'next/link'
import { ViewTransition, useMemo, useState } from 'react'

import type { Warranty } from '@/db/schema'
import type { Thumb } from '@/lib/phone-art'
import { cardPrices, configLabel, rupees, sizeLabel } from '@/lib/prices'
import { PhoneThumb } from './PhoneArt'

/**
 * The filterable list on a brand page, adapted from PCPrice's CategoryList.
 *
 * Filtering runs in the browser so the page stays prerendered: the first HTML
 * holds every phone, out of stock included. A brand page is the crawl path to
 * its phone pages, so a filter that dropped rows on the server would orphan
 * them.
 *
 * Unticking a warranty class or a shop re-prices every card from the offers
 * still allowed: the question here is "where is it cheapest, on my terms".
 */

export type BrandRow = {
  phoneId: string
  href: string
  model: string
  ramGb: number | null
  storageGb: number
  esimOnly: boolean
  art: Thumb
  offers: {
    shop: string
    warranty: Warranty
    priceLkr: number
    inStock: boolean
    /** Not seen for over a week (10 days at weekly shops): shown as last seen, never as a current price. */
    stale: boolean
    seenAt: string
  }[]
}

type WarrantyFilter = 'company' | 'shop' | 'unstated'
type Sort = 'low' | 'high' | 'shops'

const WARRANTY_FILTERS: { key: WarrantyFilter; label: string; dot: string }[] = [
  { key: 'company', label: 'Company', dot: 'bg-live' },
  { key: 'shop', label: 'Shop', dot: 'bg-check' },
  { key: 'unstated', label: 'Not stated', dot: 'shadow-[inset_0_0_0_2px_var(--color-ink-3)]' },
]

/** Apple's own warranty files under Company (decisions, 2026-10-25). */
const filterOf = (w: Warranty): WarrantyFilter => (w === 'company' || w === 'apple' ? 'company' : w)

function toggle<T>(set: Set<T>, value: T): Set<T> {
  const next = new Set(set)
  if (next.has(value)) next.delete(value)
  else next.add(value)
  return next
}

const legend = 'mb-2 p-0 text-[16px] font-bold tracking-[-0.01em]'
const checkRow = 'flex min-h-11 cursor-pointer items-center gap-2.5 text-[16px]'
const checkbox = 'h-5 w-5 accent-accent'

function Chip({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  return (
    <label
      className={`inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus ${
        on ? 'bg-ink text-paper' : 'btn-quiet'
      }`}
    >
      <input type="checkbox" checked={on} onChange={onChange} className="sr-only" />
      {label}
    </label>
  )
}

export function BrandList({ rows, shops }: { rows: BrandRow[]; shops: string[] }) {
  const [warranties, setWarranties] = useState<Set<WarrantyFilter>>(new Set(['company', 'shop', 'unstated']))
  const [storage, setStorage] = useState<Set<number>>(new Set())
  const [ram, setRam] = useState<Set<number>>(new Set())
  const [shopsOn, setShopsOn] = useState<Set<string>>(new Set(shops))
  const [inStockOnly, setInStockOnly] = useState(false)
  const [sort, setSort] = useState<Sort>('low')
  const [open, setOpen] = useState(false)

  const storages = useMemo(() => [...new Set(rows.map((r) => r.storageGb))].sort((a, b) => a - b), [rows])
  const rams = useMemo(
    () => [...new Set(rows.flatMap((r) => (r.ramGb === null ? [] : [r.ramGb])))].sort((a, b) => a - b),
    [rows],
  )

  const shown = useMemo(() => {
    const priced = rows.flatMap((row) => {
      if (storage.size && !storage.has(row.storageGb)) return []
      if (ram.size && (row.ramGb === null || !ram.has(row.ramGb))) return []
      const offers = row.offers.filter((o) => shopsOn.has(o.shop) && warranties.has(filterOf(o.warranty)))
      if (offers.length === 0) return []
      const prices = cardPrices(offers)
      if (!prices || (inStockOnly && prices.standing.kind !== 'stock')) return []
      return [
        {
          row,
          standing: prices.standing,
          price: prices.overall.priceLkr,
          company: prices.company,
          shops: new Set(offers.map((o) => o.shop)).size,
        },
      ]
    })
    return priced.sort(
      (a, b) =>
        Number(b.standing.kind === 'stock') - Number(a.standing.kind === 'stock') ||
        (sort === 'shops' ? b.shops - a.shops : 0) ||
        (sort === 'high' ? b.price - a.price : a.price - b.price),
    )
  }, [rows, storage, ram, shopsOn, warranties, inStockOnly, sort])

  const summary =
    (storage.size ? ` with ${[...storage].sort((a, b) => a - b).map(sizeLabel).join(' or ')}` : '') +
    (inStockOnly ? ', in stock' : '')

  const reset = () => {
    setWarranties(new Set(['company', 'shop', 'unstated']))
    setStorage(new Set())
    setRam(new Set())
    setShopsOn(new Set(shops))
    setInStockOnly(false)
  }

  return (
    <div className="flex flex-wrap items-start gap-6 lg:gap-10">
      <div className="basis-full lg:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls="filters"
          onClick={() => setOpen((o) => !o)}
          className="btn-quiet inline-flex min-h-11 cursor-pointer items-center rounded-full px-5 text-[16px] font-semibold"
        >
          {open ? 'Hide filters' : 'Filters'}
        </button>
      </div>

      <aside id="filters" aria-label="Filters" className={`${open ? 'flex' : 'hidden'} min-w-0 flex-[1_1_240px] flex-col gap-7 lg:flex`}>
        <fieldset className="m-0 border-0 p-0">
          <legend className={legend}>Warranty</legend>
          <div className="flex flex-col gap-1">
            {WARRANTY_FILTERS.map((f) => (
              <label key={f.key} className={checkRow}>
                <input
                  type="checkbox"
                  checked={warranties.has(f.key)}
                  onChange={() => setWarranties((s) => toggle(s, f.key))}
                  className={checkbox}
                />
                <span aria-hidden className={`h-2.5 w-2.5 rounded-full ${f.dot}`} />
                {f.label}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 border-0 p-0">
          <legend className={legend}>Storage</legend>
          <div className="flex flex-wrap gap-2">
            {storages.map((gb) => (
              <Chip key={gb} on={storage.has(gb)} label={sizeLabel(gb)} onChange={() => setStorage((s) => toggle(s, gb))} />
            ))}
          </div>
        </fieldset>

        {rams.length > 0 && (
          <fieldset className="m-0 border-0 p-0">
            <legend className={legend}>RAM</legend>
            <div className="flex flex-wrap gap-2">
              {rams.map((gb) => (
                <Chip key={gb} on={ram.has(gb)} label={`${gb} GB`} onChange={() => setRam((s) => toggle(s, gb))} />
              ))}
            </div>
          </fieldset>
        )}

        <fieldset className="m-0 border-0 p-0">
          <legend className={legend}>Shop</legend>
          <div className="flex flex-col gap-1">
            {shops.map((shop) => (
              <label key={shop} className={checkRow}>
                <input type="checkbox" checked={shopsOn.has(shop)} onChange={() => setShopsOn((s) => toggle(s, shop))} className={checkbox} />
                {shop}
              </label>
            ))}
          </div>
        </fieldset>

        <label className={`${checkRow} font-semibold`}>
          <input type="checkbox" checked={inStockOnly} onChange={() => setInStockOnly((v) => !v)} className={checkbox} />
          In stock only
        </label>
      </aside>

      <section aria-label="Phones" className="min-w-0 flex-[999_1_640px]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <p className="m-0 text-[16px] text-ink-2" aria-live="polite">
            <strong className="text-ink">
              {shown.length} {shown.length === 1 ? 'phone' : 'phones'}
            </strong>
            {summary}
          </p>
          <label className="flex items-center gap-2.5 text-[15px] text-ink-3">
            Sort
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as Sort)}
              className="h-11 rounded-full border border-line-strong bg-card px-4 text-[15px] font-semibold text-ink"
            >
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="shops">Most shops</option>
            </select>
          </label>
        </div>

        {shown.length === 0 ? (
          <div className="flex flex-col items-start gap-3 rounded-[28px] bg-silver px-6 py-5 text-[16px] text-ink-2">
            No phone matches these filters.
            <button type="button" onClick={reset} className="min-h-11 cursor-pointer font-bold text-link">
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-3 p-0 sm:gap-4">
            {shown.map((p) => (
              <li key={p.row.phoneId} className="flex min-w-0 [contain-intrinsic-size:auto_180px] [content-visibility:auto]">
                <Link href={p.row.href} className="lift relative flex min-h-[172px] w-full flex-col overflow-hidden rounded-[28px] bg-card p-5 pr-[104px] sm:p-6 sm:pr-[108px]">
                  <ViewTransition name={`phone-${p.row.phoneId}`} share="morph" default="none">
                    <span className="text-[18px] font-bold leading-[1.25] tracking-[-0.015em]">{p.row.model}</span>
                  </ViewTransition>
                  <span className="mt-0.5 text-[15px] text-ink-2">{configLabel(p.row)}</span>
                  <span className="mt-auto pt-3">
                    <span className={`block whitespace-nowrap text-[26px] font-bold leading-[1.2] tracking-[-0.03em] ${p.standing.kind === 'stock' ? '' : 'text-ink-3'}`}>
                      {rupees(p.price)}
                    </span>
                    <span className="block text-[14px] text-ink-2">
                      {p.standing.kind === 'stock'
                        ? `${p.shops} ${p.shops === 1 ? 'shop' : 'shops'}`
                        : p.standing.kind === 'out'
                          ? 'Out of stock'
                          : `Last seen ${p.standing.on}`}
                    </span>
                    {p.company !== null && (
                      <span className="mt-1 block text-[14px] text-live-ink">
                        Company warranty <span className="whitespace-nowrap">{rupees(p.company.priceLkr)}</span>
                        {p.company.inStock ? '' : ', out of stock'}
                      </span>
                    )}
                  </span>
                  <PhoneThumb art={p.row.art} className="stand absolute -right-1 top-7 h-[176px] w-[92px]" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
