import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { findDeals } from './deals'
import { summarisePhone, toOffer } from './prices'
import { WEEKLY_SHOPS, fillWeekly, mergeLows, type WeeklyRow } from './weekly'

const NOW = new Date('2026-10-25T06:00:00Z')
const TODAY = '2026-10-25'
const ID = 'honor-x8d-8gb-256gb'
const row = (day: string, over: Partial<WeeklyRow> = {}): WeeklyRow => ({
  phoneId: ID, shop: 'lifemobile.lk', warranty: 'shop', day, priceLkr: 100000, inStock: true, ...over,
})
const offer = (shop: string, priceLkr: number, daysAgo: number) =>
  toOffer(
    { shop, warranty: 'shop', warrantyText: null, priceLkr, url: `https://${shop}/x`, inStock: true, scrapedAt: new Date(NOW.getTime() - daysAgo * 86_400_000) },
    NOW,
  )

test('a weekly shop stays current for 10 days, a nightly shop for 7', () => {
  assert.equal(offer('lifemobile.lk', 100000, 10).stale, false)
  assert.equal(offer('lifemobile.lk', 100000, 10.1).stale, true)
  assert.equal(offer('banana.lk', 100000, 8).stale, true)
})

test('a price holds until the next sighting, 10 days at most, and never past today', () => {
  const days = (rows: WeeklyRow[]) => fillWeekly(rows, TODAY).map((r) => r.day)
  assert.deepEqual(days([row('2026-10-23')]), ['2026-10-23', '2026-10-24', '2026-10-25'])
  assert.equal(days([row('2026-10-01')]).at(-1), '2026-10-11')
  const filled = fillWeekly([row('2026-10-20'), row('2026-10-22', { warranty: 'company', inStock: false })], TODAY)
  assert.deepEqual(filled.filter((r) => r.inStock).map((r) => r.day), ['2026-10-20', '2026-10-21'])
})

test('a weekly shop that is always cheaper is not a price drop', () => {
  const nightly = Array.from({ length: 24 }, (_, i) => ({ day: `2026-10-${String(i + 1).padStart(2, '0')}`, lowestLkr: 110000 }))
  const weekly = ['2026-10-01', '2026-10-08', '2026-10-15', '2026-10-22'].map((d) => row(d))
  const phone = summarisePhone({ phoneId: ID, brand: 'Honor', model: 'X8d', ramGb: 8, storageGb: 256, esimOnly: false }, 'honor', [
    offer('lifemobile.lk', 100000, 3), offer('banana.lk', 110000, 0.5),
  ])
  assert.equal(findDeals({ honor: [phone] }, { [ID]: mergeLows(nightly, weekly) }, NOW).length, 1)
  assert.deepEqual(findDeals({ honor: [phone] }, { [ID]: mergeLows(nightly, fillWeekly(weekly, TODAY)) }, NOW), [])
})

test('every weekly shop has a workflow that runs one day a week', () => {
  for (const shop of WEEKLY_SHOPS) {
    const yml = readFileSync(`.github/workflows/scrape-${shop.replace('.lk', '')}.yml`, 'utf8')
    assert.match(yml, /cron: '\d+ \d+ \* \* \d'/, shop)
  }
})
