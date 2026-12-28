import assert from 'node:assert/strict'
import { test } from 'node:test'

import { createFallbackGet } from './firecrawl'

const page = (status: number, body = '') => ({ status, body, cookie: null, url: 'https://shop.lk/' })

function setup(status: number, opts: { apiKey?: string; maxPages?: number } = {}) {
  const calls = { direct: 0, firecrawl: 0 }
  const get = createFallbackGet('shop.lk', () => {}, {
    apiKey: opts.apiKey ?? 'test-key',
    maxPages: opts.maxPages,
    direct: async () => (calls.direct++, page(status, 'direct')),
    viaFirecrawl: async () => (calls.firecrawl++, page(200, 'firecrawl')),
  })
  return { get, calls }
}

test('a shop that answers is never read through Firecrawl', async () => {
  const { get, calls } = setup(200)
  assert.equal((await get('https://shop.lk/1')).body, 'direct')
  assert.deepEqual(calls, { direct: 1, firecrawl: 0 })
})

test('after a block, the rest of the run goes through Firecrawl', async () => {
  for (const status of [403, 429]) {
    const { get, calls } = setup(status)
    assert.equal((await get('https://shop.lk/1')).body, 'firecrawl')
    assert.equal((await get('https://shop.lk/2')).body, 'firecrawl')
    assert.deepEqual(calls, { direct: 1, firecrawl: 2 })
  }
})

test('without a key the block is returned to the scraper', async () => {
  const { get, calls } = setup(403, { apiKey: '' })
  assert.equal((await get('https://shop.lk/1')).status, 403)
  assert.equal(calls.firecrawl, 0)
})

test('a run stops at its page limit', async () => {
  const { get } = setup(403, { maxPages: 1 })
  await get('https://shop.lk/1')
  await assert.rejects(get('https://shop.lk/2'), /over 1 Firecrawl pages/)
})
