import assert from 'node:assert/strict'
import { test } from 'node:test'

import { SHOP_PROFILES } from '@/lib/shops'
import { TRACKED_SHOPS } from '@/lib/site'

import { scrapers, shopKeys } from './index'

// The footer, the home page's shop cards and the scrapers each keep their own
// list. A shop added to one and not the others is scraped but never shown, or
// shown with no prices.
test('every scraper is a tracked shop with a profile, and the reverse', () => {
  assert.deepEqual([...shopKeys].sort(), [...TRACKED_SHOPS].sort())
  assert.deepEqual(Object.keys(SHOP_PROFILES).sort(), [...TRACKED_SHOPS].sort())
})

test('each scraper is keyed by its own shop and covers phones', () => {
  for (const [key, scraper] of Object.entries(scrapers)) {
    assert.equal(scraper.shop, key)
    assert.ok(scraper.categories.includes('phones'), `${key} has no phones category`)
    assert.ok(scraper.baseUrl.startsWith('https://'), `${key} baseUrl is not https`)
  }
})
