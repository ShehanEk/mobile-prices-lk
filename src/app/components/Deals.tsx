'use client'

import Link from 'next/link'
import { useState } from 'react'

import type { DealItem } from '@/lib/deals'
import type { Thumb } from '@/lib/phone-art'
import { rupees } from '@/lib/prices'
import { PhoneThumb } from './PhoneArt'

type Drop = DealItem & { art: Thumb }

/** The page draws the `ThumbSprite` these rows point at. */
export function DealsList({ deals }: { deals: Drop[] }) {
  const [brand, setBrand] = useState<string | null>(null)
  const counts = new Map<string, number>()
  for (const d of deals) counts.set(d.brand, (counts.get(d.brand) ?? 0) + 1)
  const shown = brand ? deals.filter((d) => d.brand === brand) : deals

  const chip = (on: boolean) => `inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-[15px] font-semibold ${on ? 'bg-ink text-paper' : 'btn-quiet'}`

  return (
    <div className="flex flex-col gap-5">
      {counts.size > 1 && (
        <div role="group" aria-label="Filter price drops by brand" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={brand === null} onClick={() => setBrand(null)} className={chip(brand === null)}>
            All {deals.length}
          </button>
          {[...counts].map(([b, n]) => (
            <button key={b} type="button" aria-pressed={brand === b} onClick={() => setBrand(b)} className={chip(brand === b)}>
              {b} {n}
            </button>
          ))}
        </div>
      )}

      <section aria-labelledby="drops-count">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="drops-count" aria-live="polite" className="m-0 text-[22px] font-bold tracking-[-0.02em]">
            {shown.length} {shown.length === 1 ? 'price drop' : 'price drops'} today
          </h2>
          <span className="text-[15px] text-ink-3">Biggest saving first</span>
        </div>
        <ul className="m-0 list-none overflow-hidden rounded-[28px] bg-card p-0 sm:rounded-[36px]">
          {shown.map((d) => (
            <li key={d.phoneId} className="border-b border-line-soft last:border-b-0">
              <Link href={`/${d.brandSlug}/${d.phoneId}`} className="row flex items-center gap-4 px-5 py-4 sm:gap-6 sm:px-8 sm:py-5">
                <PhoneThumb art={d.art} className="h-[88px] w-[46px] self-start sm:self-center" />
                <span className="flex min-w-0 flex-1 flex-col justify-between gap-x-6 gap-y-1.5 sm:flex-row sm:items-center">
                  <span className="flex min-w-0 flex-col">
                    <span className="text-[18px] font-bold leading-[1.25] tracking-[-0.015em]">
                      {d.brand} {d.model}
                    </span>
                    <span className="text-[15px] text-ink-2">{d.config}</span>
                    <span className="mt-1 text-[15px] font-semibold text-live-ink">
                      {d.percent}% less, save {rupees(d.savingLkr)}
                      {d.lowest && <span className="block text-ink-2">Lowest in 30 days</span>}
                    </span>
                  </span>
                  <span className="flex flex-col sm:items-end sm:text-right">
                    <span className="whitespace-nowrap text-[26px] font-bold leading-[1.2] tracking-[-0.03em]">{rupees(d.priceLkr)}</span>
                    <span className="text-[15px] text-ink-2">
                      <s>{rupees(d.usualLkr)}</s> at {d.shop}
                    </span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="m-0 mt-4 max-w-[80ch] text-[15px] leading-normal text-ink-3">
          The crossed-out price is the phone’s usual one: the median of the lowest in-stock price on each of the last 30
          days we checked. Prices change between our checks; confirm with the shop before you buy.
        </p>
      </section>
    </div>
  )
}
