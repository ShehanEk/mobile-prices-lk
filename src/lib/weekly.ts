import type { Warranty } from '@/db/schema'

import type { PricePoint } from './prices'

/**
 * Shops crawled once a week rather than every night, because each page costs a
 * Firecrawl credit (src/lib/firecrawl.ts). Their price holds between crawls:
 * `toOffer` keeps it current for WEEKLY_STALE_AFTER_DAYS, and the daily history
 * is filled in to match, so deals compare like with like. Keep in step with the
 * shops' workflows.
 */
export const WEEKLY_SHOPS: readonly string[] = ['lifemobile.lk', 'simplytek.lk']

/** A week, plus three days for a late run or a failed one to be run again. */
export const WEEKLY_STALE_AFTER_DAYS = 10

/** A `price_history` row of a weekly shop. */
export type WeeklyRow = {
  phoneId: string
  shop: string
  warranty: Warranty
  /** YYYY-MM-DD */
  day: string
  priceLkr: number
  inStock: boolean
}

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10)

/**
 * Each row repeated for the days until the shop's next sighting of that phone
 * (any warranty, in stock or not), WEEKLY_STALE_AFTER_DAYS at most, and never
 * past `today`.
 *
 * Without this a weekly shop is in the day's lowest price one day in seven. A
 * shop that is always 9% cheaper would then sit 9% under the "usual" price
 * every day, and show as a price drop it never made.
 */
export function fillWeekly(rows: WeeklyRow[], today: string): WeeklyRow[] {
  const key = (r: WeeklyRow) => `${r.phoneId} ${r.shop}`
  const daysSeen = new Map<string, string[]>()
  for (const r of rows) {
    const list = daysSeen.get(key(r))
    if (list) list.push(r.day)
    else daysSeen.set(key(r), [r.day])
  }

  return rows.flatMap((r) => {
    const next = daysSeen.get(key(r))!.reduce<string | null>((a, d) => (d > r.day && (a === null || d < a) ? d : a), null)
    const out = [r]
    for (let n = 1; n <= WEEKLY_STALE_AFTER_DAYS; n++) {
      const day = addDays(r.day, n)
      if (day > today || (next !== null && day >= next)) break
      out.push({ ...r, day })
    }
    return out
  })
}

/** `points` with the weekly shops' filled in-stock prices taken into each day's low. */
export function mergeLows(points: PricePoint[], filled: WeeklyRow[]): PricePoint[] {
  const byDay = new Map(points.map((p) => [p.day, p.lowestLkr]))
  for (const r of filled) if (r.inStock) byDay.set(r.day, Math.min(byDay.get(r.day) ?? Infinity, r.priceLkr))
  return [...byDay].map(([day, lowestLkr]) => ({ day, lowestLkr })).sort((a, b) => (a.day < b.day ? -1 : 1))
}
