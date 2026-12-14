import assert from 'node:assert/strict'
import { test } from 'node:test'

import { listUrl, parseListPage, parseProductPage, pickPerStorage } from './abans'

const card = (opts: { id: string; slug: string; name: string; selling: string; market?: string; out?: boolean }) => `
<div class="product-list-item">
  <div class="grid-product-wapper">
    <div class="product-imgage">
      <a href="https://buyabans.com/${opts.slug}"><img class="grid-product-img" src="https://img/${opts.id}.webp" alt="${opts.name}"></a>
      <div class="products-btn-set">
        <a class="home-buynow ${opts.out ? 'list-out-btn' : ''}" href="https://buyabans.com/${opts.slug}">${opts.out ? 'OUT OF STOCK' : 'VIEW MORE'}</a>
        <div class="btn-which-list" data-product-id="${opts.id}"></div>
      </div>
    </div>
    <div class="grid-pro-drtail-con">
      <div class="pro-name-compact" title="${opts.name}">${opts.name}</div>
      <div class="col-lg-12 hprice-con">
        ${opts.market ? `<span class="market-price">${opts.market}</span>` : ''}
        <span class="selling-price">${opts.selling}</span>
      </div>
    </div>
  </div>
</div>`

const listBody = JSON.stringify({
  html:
    card({ id: '21432', slug: 'vivo-v80-5g-8gb-256gb-orange', name: 'vivo V80 5G 8GB + 256GB - Orange', selling: 'Rs. 299,990' }) +
    card({ id: '6074', slug: 'iphone-14-128gb-blue', name: 'iPhone 14 -128GB - Blue', selling: 'Rs. 211,999', market: 'Rs. 220,998' }) +
    card({ id: '9', slug: 'old-phone', name: 'Old Phone 4GB + 64GB', selling: 'Rs. 19,999', out: true }),
  links: [
    { label: '&laquo; Previous', url: null },
    { label: '1', url: 'x?page=1' },
    { label: '2', url: 'x?page=2' },
    { label: '10', url: 'x?page=10' },
    { label: 'Next &raquo;', url: 'x?page=2' },
  ],
})

test('listUrl: the JSON grid endpoint with the category path as id', () => {
  const url = new URL(listUrl('apple-product/iphone', 3))
  assert.equal(url.pathname, '/product-list')
  assert.equal(url.searchParams.get('category_id'), 'apple-product/iphone')
  assert.equal(url.searchParams.get('page'), '3')
})

test('parseListPage: cards with price, struck price, stock and last page', () => {
  const { cards, lastPage } = parseListPage(listBody)
  assert.equal(lastPage, 10)
  assert.equal(cards.length, 3)
  assert.deepEqual(cards[0], {
    id: '21432',
    title: 'vivo V80 5G 8GB + 256GB - Orange',
    url: 'https://buyabans.com/vivo-v80-5g-8gb-256gb-orange',
    priceLkr: 299990,
    listPriceLkr: null,
    inStock: true,
    imageUrl: 'https://img/21432.webp',
  })
  assert.equal(cards[1].priceLkr, 211999)
  assert.equal(cards[1].listPriceLkr, 220998)
  assert.equal(cards[2].inStock, false)
})

test('parseListPage: an empty page and null links', () => {
  assert.deepEqual(parseListPage(JSON.stringify({ html: '', links: null })), { cards: [], lastPage: 1 })
})

const variant = (id: number, name: string, cap: string, price: number, special: number | null, stock: number) => ({
  id,
  sku: `SKU-${id}`,
  name,
  capacity_name: cap,
  price: `${price}.0000`,
  special_price: special == null ? null : `${special}.0000`,
  in_stock_inventory: stock,
  status: 1,
})

const productPage = (variants: unknown[]) =>
  `<html><body><product-component :product="${JSON.stringify({ id: 1, type: 'configurable', variants })
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')}"></product-component></body></html>`

test('parseProductPage: variants with storage, selling price and stock', () => {
  const vs = parseProductPage(
    productPage([
      variant(1, 'Apple iPhone 18 Pro Max 256GB - Burgundy', '256GB', 676000, 676000, 0),
      variant(2, 'Apple iPhone 18 Pro Max 256GB - Glacier', '256GB', 676000, 676000, 5),
      variant(3, 'Apple iPhone 16 Pro 128GB - Black', '128GB', 467999, 401999, 2),
    ]),
  )
  assert.equal(vs.length, 3)
  assert.deepEqual(vs[1], {
    id: '2',
    sku: 'SKU-2',
    name: 'Apple iPhone 18 Pro Max 256GB - Glacier',
    storage: '256GB',
    priceLkr: 676000,
    listPriceLkr: null,
    inStock: true,
  })
  assert.equal(vs[2].priceLkr, 401999)
  assert.equal(vs[2].listPriceLkr, 467999)
})

test('parseProductPage: no component or broken JSON gives no variants', () => {
  assert.deepEqual(parseProductPage('<html></html>'), [])
  assert.deepEqual(parseProductPage('<product-component :product="{oops"></product-component>'), [])
})

test('pickPerStorage: one per storage, in stock before cheaper', () => {
  const vs = parseProductPage(
    productPage([
      variant(1, 'X 256GB - Red', '256GB', 500, 500, 0),
      variant(2, 'X 256GB - Blue', '256GB', 600, 600, 3),
      variant(3, 'X 512GB - Red', '512GB', 800, 800, 0),
      variant(4, 'X 512GB - Blue', '512GB', 700, 700, 0),
    ]),
  )
  const picked = pickPerStorage(vs)
  assert.deepEqual(
    picked.map((v) => [v.storage, v.id]),
    [
      ['256GB', '2'],
      ['512GB', '4'],
    ],
  )
})
