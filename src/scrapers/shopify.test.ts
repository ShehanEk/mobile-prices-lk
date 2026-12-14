import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  fromJson,
  fromProductPage,
  handlesFromCollection,
  isNotNewShopify,
  pickVariant,
  productTitle,
  shopifyGroups,
  splitTitleWarranty,
} from './shopify'

// Shaped like simplytek.lk's /collections/mobile-phones/products.json, 2026-12-14.
const simplytekRedmi = {
  id: 10090299752767,
  title: 'Xiaomi Redmi 15C Smartphone',
  handle: 'xiaomi-redmi-15c-smartphone',
  vendor: 'SimplyTek',
  product_type: '',
  tags: [],
  options: [
    { name: 'Storage', position: 1 },
    { name: 'Color', position: 2 },
  ],
  images: [{ src: 'https://cdn.shopify.com/redmi.webp' }],
  variants: [
    { id: 1, option1: '4GB RAM 128GB ROM', option2: 'Black', option3: null, price: '56999.00', compare_at_price: '59999.00', available: true, sku: null },
    { id: 2, option1: '4GB RAM 128GB ROM', option2: 'Green', option3: null, price: '56999.00', compare_at_price: '59999.00', available: false, sku: null },
    { id: 3, option1: '8GB RAM 256GB ROM', option2: 'Black', option3: null, price: '65499.00', compare_at_price: null, available: false, sku: null },
    { id: 4, option1: '8GB RAM 256GB ROM', option2: 'Blue', option3: null, price: '65499.00', compare_at_price: null, available: true, sku: null },
  ],
}

test('json products: rupee prices, options in position order', () => {
  const p = fromJson(simplytekRedmi)
  assert.deepEqual(p.optionNames, ['Storage', 'Color'])
  assert.equal(p.variants[0].priceLkr, 56999)
  assert.equal(p.variants[0].listPriceLkr, 59999)
  assert.equal(p.variants[2].listPriceLkr, null)
  assert.deepEqual(p.variants[0].options, ['4GB RAM 128GB ROM', 'Black'])
})

test('colours merge into one row per storage, priced from a buyable variant', () => {
  const groups = shopifyGroups(fromJson(simplytekRedmi))
  assert.equal(groups.length, 2)
  assert.deepEqual(groups[1].attrs, { Storage: '8GB RAM 256GB ROM' })
  // Black is sold out, Blue is not: the row should say in stock.
  assert.equal(pickVariant(groups[1].variants)?.id, 4)
})

test('"Default Title" is not an option', () => {
  const p = fromJson({
    id: 9,
    title: 'Iphone 17 - 256 GB',
    handle: 'iphone-17',
    options: [{ name: 'Title', position: 1 }],
    variants: [{ id: 5, option1: 'Default Title', price: '349000.00', available: true }],
  })
  assert.deepEqual(shopifyGroups(p)[0].attrs, {})
})

test('without option names nothing merges', () => {
  const p = fromJson(simplytekRedmi)
  p.optionNames = []
  assert.equal(shopifyGroups(p).length, 4)
})

test('pickVariant falls back to a priced variant when none is buyable', () => {
  const v = (id: number, priceLkr: number | null, available: boolean) => ({ id, options: [], priceLkr, listPriceLkr: null, available, sku: null })
  assert.equal(pickVariant([v(1, null, true), v(2, 100, false)])?.id, 2)
  assert.equal(pickVariant([v(1, null, true)]), null)
})

// Cut down from francium.lk/products/iphone-17-pro, 2026-12-14.
const franciumPage = `
<html><head>
<script>var meta = {"product":{"id":8352460242988,"vendor":"Apple","type":"Mobile Phones","handle":"iphone-17-pro","variants":[{"id":11,"price":55090000,"name":"iPhone 17 Pro - Orange \\/ 256GB \\/ Gnext","public_title":"Orange \\/ 256GB \\/ Gnext","sku":null},{"id":12,"price":65490000,"name":"iPhone 17 Pro - Orange \\/ 512GB \\/ Gnext","public_title":"Orange \\/ 512GB \\/ Gnext","sku":null}]},"page":{"pageType":"product"}};
for (var attr in meta) {}</script>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"iPhone 17 Pro","image":["https://cdn.shopify.com/i17p.jpg"],"offers":[{"@type":"Offer","availability":"https://schema.org/InStock","price":550900,"priceCurrency":"LKR","url":"https://www.francium.lk/products/iphone-17-pro?variant=11"},{"@type":"Offer","availability":"https://schema.org/OutOfStock","price":654900,"priceCurrency":"LKR","url":"https://www.francium.lk/products/iphone-17-pro?variant=12"}]}</script>
<script type="application/json" data-standard-events-variant>{"id": 11, "options": [{"name": "Color", "value": "Orange"},{"name": "Storage", "value": "256GB"},{"name": "Warranty", "value": "Gnext"}]}</script>
<script type="application/json" data-variants>[{"id":11,"title":"Orange / 256GB / Gnext","options":["Orange","256GB","Gnext"],"price":55090000,"compare_at_price":null,"available":true,"sku":null},{"id":13,"title":"Silver / 256GB / Gnext","options":["Silver","256GB","Gnext"],"price":55090000,"compare_at_price":null,"available":true,"sku":null},{"id":12,"title":"Orange / 512GB / Gnext","options":["Orange","512GB","Gnext"],"price":65490000,"compare_at_price":null,"available":false,"sku":null}]</script>
</head></html>`

test('product page: theme variants, cents to rupees, option names, type', () => {
  const p = fromProductPage(franciumPage, 'iphone-17-pro')
  assert.ok(p)
  assert.equal(p.title, 'iPhone 17 Pro')
  assert.equal(p.vendor, 'Apple')
  assert.equal(p.productType, 'Mobile Phones')
  assert.deepEqual(p.optionNames, ['Color', 'Storage', 'Warranty'])
  assert.equal(p.variants.length, 3)
  assert.equal(p.variants[0].priceLkr, 550900)
  assert.equal(p.variants[2].available, false)
  assert.equal(p.imageUrl, 'https://cdn.shopify.com/i17p.jpg')

  const groups = shopifyGroups(p)
  assert.equal(groups.length, 2)
  assert.deepEqual(groups[0].attrs, { Storage: '256GB', Warranty: 'Gnext' })
})

test('product page without theme JSON: analytics meta, stock from JSON-LD', () => {
  const html = franciumPage.replace(/<script type="application\/json" data-variants>[\s\S]*?<\/script>/, '')
  const p = fromProductPage(html, 'iphone-17-pro')
  assert.ok(p)
  assert.deepEqual(
    p.variants.map((v) => [v.id, v.priceLkr, v.available, v.options.join('|')]),
    [
      [11, 550900, true, 'Orange|256GB|Gnext'],
      [12, 654900, false, 'Orange|512GB|Gnext'],
    ],
  )
})

test('a delisted product page (no variants) gives nothing', () => {
  const html = '<script>var meta = {"product":{"id":1,"vendor":"Apple","type":"Mobile Phones","variants":[]},"page":{}};\n</script>'
  assert.equal(fromProductPage(html, 'iphone-14'), null)
})

test('collection handles, de-duplicated, in page order', () => {
  const html = '<a href="/products/iphone-duo">x</a><a href="/collections/x/products/iphone-18-pro?v=1"></a><a href="/products/iphone-duo#r"></a>'
  assert.deepEqual(handlesFromCollection(html), ['iphone-duo', 'iphone-18-pro'])
})

test('vendor goes in front only when asked and missing', () => {
  const p = fromJson({ id: 1, title: 'iPhone 17', handle: 'i', vendor: 'Apple' })
  assert.equal(productTitle(p, true), 'Apple iPhone 17')
  assert.equal(productTitle(p, false), 'iPhone 17')
  assert.equal(productTitle({ ...p, title: 'Apple iPhone 17' }, true), 'Apple iPhone 17')
})

test('used and open-box stock is not new', () => {
  assert.equal(isNotNewShopify(fromJson({ id: 1, title: 'iPhone 15 Pre-Owned', handle: 'x' })), true)
  assert.equal(isNotNewShopify(fromJson({ id: 1, title: 'iPhone 15', handle: 'x', tags: ['Open Box'] })), true)
  assert.equal(isNotNewShopify(fromJson({ id: 1, title: 'iPhone 15', handle: 'x' })), false)
})

test('a warranty word in the product name moves out of the title', () => {
  const re = /\b(?:gnext|genxt|genext)\b/i
  assert.deepEqual(splitTitleWarranty('Apple iPhone 18 Pro Max GNEXT', re), { title: 'Apple iPhone 18 Pro Max', warranty: 'GNEXT' })
  assert.deepEqual(splitTitleWarranty('Apple iPhone 17 Pro', re), { title: 'Apple iPhone 17 Pro', warranty: null })
  assert.deepEqual(splitTitleWarranty('Apple iPhone 18 Pro GNEXT', undefined), { title: 'Apple iPhone 18 Pro GNEXT', warranty: null })
})
