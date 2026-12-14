import assert from 'node:assert/strict'
import { test } from 'node:test'

import { groupByStorage, linksFromListing, productFromPage, rowTitle } from './jsonld'

// Cut down from luxuryx.lk/apple-iphone-16, 2026-12-14.
const variant = (name: string, sku: string, price: string, availability = 'LimitedAvailability') => ({
  '@type': 'Product',
  name,
  sku,
  image: `https://luxuryx.lk/storage/${sku}.webp`,
  offers: { '@type': 'Offer', url: 'https://luxuryx.lk/apple-iphone-16', priceCurrency: 'LKR', price, availability: `https://schema.org/${availability}` },
})
const iphone16 = `<html><head>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[]}</script>
<script type="application/ld+json">[${JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'ProductGroup',
  name: 'iPhone 16',
  variesBy: ['https://schema.org/color'],
  offers: { '@type': 'AggregateOffer', url: 'https://luxuryx.lk/apple-iphone-16', lowPrice: '264000.00', highPrice: '314000.00' },
  hasVariant: [
    variant('iPhone 16 - iPhone 16 128GB Pink', 'iPhone-16-128-Pink', '264000.00', 'OutOfStock'),
    variant('iPhone 16 - iPhone 16 128GB Black', 'iPhone-16-128-Black', '264000.00'),
    variant('iPhone 16 - iPhone 16 256GB Black', 'iPhone-16-256-Black', '314000.00'),
  ],
})}]</script></head><body></body></html>`

test('a ProductGroup page gives every variant, priced and with stock', () => {
  const p = productFromPage(iphone16, 'https://luxuryx.lk/apple-iphone-16')
  assert.ok(p)
  assert.equal(p.name, 'iPhone 16')
  assert.equal(p.url, 'https://luxuryx.lk/apple-iphone-16')
  assert.equal(p.variants.length, 3)
  assert.deepEqual(p.variants[0], {
    name: 'iPhone 16 - iPhone 16 128GB Pink',
    sku: 'iPhone-16-128-Pink',
    priceLkr: 264000,
    inStock: false,
    imageUrl: 'https://luxuryx.lk/storage/iPhone-16-128-Pink.webp',
  })
  // LimitedAvailability can still be bought.
  assert.equal(p.variants[1].inStock, true)
})

test('colours merge into one group per storage', () => {
  const p = productFromPage(iphone16, 'https://luxuryx.lk/apple-iphone-16')!
  const groups = groupByStorage(p)
  assert.deepEqual(groups.map((g) => [g.storage, g.variants.length]), [['128GB', 2], ['256GB', 1]])
})

test('RAM is not taken for storage', () => {
  const groups = groupByStorage({
    name: 'Galaxy A56',
    url: 'x',
    variants: [{ name: 'Galaxy A56 8GB RAM 256GB Black', sku: null, priceLkr: 1, inStock: true, imageUrl: null }],
  })
  assert.equal(groups[0].storage, '256GB')
})

test('a variant without storage stays on its own', () => {
  const v = (name: string) => ({ name, sku: null, priceLkr: 1, inStock: true, imageUrl: null })
  const groups = groupByStorage({ name: 'Watch', url: 'x', variants: [v('Watch Black'), v('Watch Silver')] })
  assert.equal(groups.length, 2)
  assert.equal(rowTitle({ name: 'Watch', url: 'x', variants: [] }, null, v('Watch Black')), 'Watch Black')
})

test('row titles add the brand once', () => {
  const p = { name: 'iPhone 16', url: 'x', variants: [] }
  const v = { name: 'iPhone 16 - iPhone 16 128GB Pink', sku: null, priceLkr: 1, inStock: true, imageUrl: null }
  assert.equal(rowTitle(p, '128GB', v, 'Apple'), 'Apple iPhone 16 128GB')
  assert.equal(rowTitle({ ...p, name: 'Apple iPhone 16' }, '128GB', v, 'Apple'), 'Apple iPhone 16 128GB')
})

test('a plain Product page and a page with none', () => {
  const html = `<script type="application/ld+json">${JSON.stringify({
    '@type': 'Product',
    name: 'Galaxy S26 &amp; Case',
    offers: { price: 289900, availability: 'https://schema.org/InStock' },
  })}</script>`
  const p = productFromPage(html, 'https://shop.lk/s26')
  assert.equal(p?.name, 'Galaxy S26 & Case')
  assert.equal(p?.url, 'https://shop.lk/s26')
  assert.equal(p?.variants[0].priceLkr, 289900)
  assert.equal(productFromPage('<html></html>', 'x'), null)
})

test('listing links: same site, main content, no home, listing or used pages', () => {
  const html = `<nav><a href="/about">About</a></nav><main>
    <a href="/">Home</a><a href="/iphone-price-in-sri-lanka">All</a>
    <a href="/apple-iphone-16">16</a><a href="https://luxuryx.lk/iphone-15?ref=menu">15</a>
    <a href="/used-items">Used</a><a href="https://other.lk/x">x</a><a href="/apple-iphone-16#top">16 again</a>
  </main>`
  assert.deepEqual(linksFromListing(html, 'https://luxuryx.lk/iphone-price-in-sri-lanka'), [
    'https://luxuryx.lk/apple-iphone-16',
    'https://luxuryx.lk/iphone-15',
  ])
})
