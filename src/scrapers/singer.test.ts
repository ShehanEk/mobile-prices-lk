import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseListing } from './singer'

const card = (opts: { id: string; slug: string; name: string; price: string; was?: string; cart: boolean }) => `
<div class="p-2 col-lg-3 product mb-1"><div class="productfilter">
  <a href="https://www.singersl.com/product/${opts.slug}">
    <img class="card-img-top" src="https://cdn/${opts.id}.webp" alt="${opts.name}" title="${opts.name}">
  </a>
  <div class="card-body">
    <p class="product__code mb-2">CODE-${opts.id}</p>
    <h5 class="card-title product__name"><a href="https://www.singersl.com/product/${opts.slug}">${opts.name.slice(0, 20)}...</a></h5>
    <div class="product__price d-flex">
      <span class="price"> ${opts.price} ${opts.was ? `<span class="strikeout">${opts.was}</span>` : ''}</span>
      <div class="buynow">${
        opts.cart
          ? `<a data-next-process-href="https://www.singersl.com/cart/add/${opts.id}" href="#" class="add-to-cart-link cart-link-btn" data-id="${opts.id}"></a>`
          : `<a href="https://www.singersl.com/product/${opts.slug}"><img src="find-in-store.svg" title="Find in Store"></a>`
      }</div>
    </div>
  </div>
</div></div>`

const page = `<html><body>
${card({ id: '8537', slug: 'samsung-galaxy-a08-6gb-128gb-navy-blue', name: 'Samsung Galaxy A08 (6GB / 128GB) (Navy Blue)', price: 'Rs  103,590', was: 'Rs  112,590', cart: true })}
${card({ id: '9001', slug: 'nubia-v80-plus', name: 'Nubia V80 Plus (8GB / 128GB) (Stellar Silver)', price: 'Rs 59,999', cart: false })}
<ul class="pagination">
  <a href="http://www.singersl.com/products/electronics/mobile-phones/smart-phone?page=2">2</a>
  <a href="http://www.singersl.com/products/electronics/mobile-phones/smart-phone?page=8">8</a>
</ul>
</body></html>`

test('parseListing: full name from the image, selling and struck price, stock', () => {
  const { cards, lastPage } = parseListing(page)
  assert.equal(lastPage, 8)
  assert.equal(cards.length, 2)
  assert.deepEqual(cards[0], {
    id: '8537',
    code: 'CODE-8537',
    title: 'Samsung Galaxy A08 (6GB / 128GB) (Navy Blue)',
    url: 'https://www.singersl.com/product/samsung-galaxy-a08-6gb-128gb-navy-blue',
    priceLkr: 103590,
    listPriceLkr: 112590,
    inStock: true,
    imageUrl: 'https://cdn/8537.webp',
  })
})

test('parseListing: "Find in Store" leaves stock unknown', () => {
  const { cards } = parseListing(page)
  assert.equal(cards[1].priceLkr, 59999)
  assert.equal(cards[1].listPriceLkr, null)
  assert.equal(cards[1].inStock, null)
  assert.equal(cards[1].id, null)
})

test('parseListing: a page past the end has no cards', () => {
  assert.deepEqual(parseListing('<html><body><p>No products</p></body></html>'), { cards: [], lastPage: 1 })
})
