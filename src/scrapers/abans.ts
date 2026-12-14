import * as cheerio from 'cheerio'

import { parseLkr, politeGet } from '@/lib/http'

import type { Category, ScrapeOptions, ScrapedRow, Scraper } from './types'
import { assertNotBlocked, decodeEntities } from './woocommerce'

/**
 * buyabans.com — Abans, a Bagisto (Laravel) shop. robots.txt allows all.
 *
 * Category pages fill their grid from `/product-list?category_id=<path>&page=N`,
 * which answers JSON: `html` (the product cards) and `links` (pagination). A
 * card names the product, its selling price, a struck "market" price when
 * discounted, and an OUT OF STOCK button when it cannot be bought.
 *
 * Most phones are one product per colour, with RAM and storage in the name
 * ("vivo V80 5G 8GB + 256GB - Orange"), so the card is enough. iPhones are one
 * product per model ("Apple iPhone 18 Pro Max") with storage as a variant: for
 * a card naming no storage the product page is read, whose
 * `<product-component :product="…">` JSON lists every variant with its
 * capacity, price and stock. One row per storage, colours merged.
 */

const BASE = 'https://buyabans.com'
const SHOP = 'buyabans.com'

const LISTINGS: Partial<Record<Category, string[]>> = {
  phones: ['mobile-phone-device/mobile-phones-/smart-mobile-phones', 'apple-product/iphone'],
}

const NOT_NEW = /\b(open[\s-]*box|used|refurb(?:ished)?|pre[\s-]*owned|b[\s-]*grade)\b/i
const STORAGE = /\b\d+\s*(?:GB|TB)\b/i

export type AbansCard = {
  id: string | null
  title: string
  url: string
  priceLkr: number | null
  listPriceLkr: number | null
  inStock: boolean
  imageUrl: string | null
}

export function listUrl(category: string, page: number): string {
  const q = new URLSearchParams({
    category_id: category,
    stamp_banner_id: '0',
    sort: 'new_arrivals',
    is_search_list: 'false',
    aging_only: '0',
    page: String(page),
  })
  return `${BASE}/product-list?${q}`
}

type ListResponse = { html?: string | null; links?: { label?: string; url?: string | null }[] | null }

/** The cards on one page, and the last page number the pagination offers. */
export function parseListPage(body: string): { cards: AbansCard[]; lastPage: number } {
  const json = JSON.parse(body) as ListResponse
  const $ = cheerio.load(json.html ?? '')
  const cards: AbansCard[] = []
  $('.product-list-item').each((_, el) => {
    const item = $(el)
    const link = item.find('.product-imgage a[href]').first().attr('href') ?? item.find('a[href]').first().attr('href')
    const title = decodeEntities(item.find('.pro-name-compact').first().text()).trim()
    if (!link || !title) return
    const market = item.find('.market-price').first().text()
    const outOfStock =
      item.find('.list-out-btn').length > 0 || /out of stock/i.test(item.find('.products-btn-set').text())
    cards.push({
      id: item.find('[data-product-id]').first().attr('data-product-id') ?? null,
      title,
      url: new URL(link, BASE).href,
      priceLkr: parseLkr(item.find('.selling-price').first().text()),
      listPriceLkr: market ? parseLkr(market) : null,
      inStock: !outOfStock,
      imageUrl: item.find('img.grid-product-img').first().attr('src') ?? null,
    })
  })
  const pages = (json.links ?? []).map((l) => Number(l.label)).filter((n) => Number.isInteger(n) && n > 0)
  return { cards, lastPage: Math.max(1, ...pages) }
}

type AbansVariantJson = {
  id?: number | string
  sku?: string | null
  name?: string | null
  capacity_name?: string | null
  price?: string | number | null
  special_price?: string | number | null
  in_stock_inventory?: number | string | null
  status?: number | string | null
}

export type AbansVariant = {
  id: string | null
  sku: string | null
  name: string
  storage: string | null
  priceLkr: number | null
  listPriceLkr: number | null
  inStock: boolean
}

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

/** The variants on a product page, or [] for a page with none (a simple product). */
export function parseProductPage(html: string): AbansVariant[] {
  const $ = cheerio.load(html)
  const raw = $('product-component').first().attr(':product')
  if (!raw) return []
  let product: { variants?: AbansVariantJson[] | null }
  try {
    product = JSON.parse(raw)
  } catch {
    return []
  }
  return (product.variants ?? [])
    .filter((v) => String(v.status ?? '1') === '1')
    .map((v) => {
      const price = num(v.price)
      const special = num(v.special_price)
      const selling = special != null && (price == null || special < price) ? special : price
      return {
        id: v.id != null ? String(v.id) : null,
        sku: v.sku?.trim() || null,
        name: decodeEntities(v.name ?? '').trim(),
        storage: v.capacity_name?.replace(/\s+/g, '').toUpperCase() || null,
        priceLkr: selling,
        listPriceLkr: price != null && selling != null && price > selling ? price : null,
        inStock: Number(v.in_stock_inventory ?? 0) > 0,
      }
    })
}

/** One variant per storage: in stock first, then cheapest. */
export function pickPerStorage(variants: AbansVariant[]): AbansVariant[] {
  const best = new Map<string, AbansVariant>()
  for (const v of variants) {
    if (v.priceLkr == null) continue
    const key = v.storage ?? `variant:${v.id ?? v.name}`
    const cur = best.get(key)
    const better =
      !cur ||
      (v.inStock && !cur.inStock) ||
      (v.inStock === cur.inStock && (v.priceLkr as number) < (cur.priceLkr as number))
    if (better) best.set(key, v)
  }
  return [...best.values()]
}

const CATEGORIES = Object.keys(LISTINGS) as Category[]

export const abans: Scraper = {
  shop: SHOP,
  baseUrl: BASE,
  categories: CATEGORIES,

  async scrape(opts: ScrapeOptions = {}) {
    const log = opts.log ?? (() => {})
    const wanted = opts.categories?.length ? opts.categories : CATEGORIES
    const cap = opts.maxProducts ?? Infinity
    const maxPages = opts.maxPages ?? 30
    const rows: ScrapedRow[] = []
    const seen = new Set<string>()

    const get = async (url: string, ajax = false) => {
      const res = await politeGet(url, { ajax })
      assertNotBlocked(SHOP, res.status, url)
      return res
    }

    for (const category of wanted) {
      for (const path of LISTINGS[category] ?? []) {
        const found: ScrapedRow[] = []
        let lastPage = 1
        for (let page = 1; page <= Math.min(lastPage, maxPages) && found.length < cap; page++) {
          const url = listUrl(path, page)
          const res = await get(url, true)
          if (res.status !== 200) {
            log(`  ${path} page ${page}: HTTP ${res.status}, stopping`)
            break
          }
          const parsed = parseListPage(res.body)
          lastPage = parsed.lastPage
          if (!parsed.cards.length) break

          for (const card of parsed.cards) {
            if (found.length >= cap) break
            if (seen.has(card.url) || NOT_NEW.test(card.title)) continue
            seen.add(card.url)

            const base = {
              category,
              retailerCategory: path,
              brand: null,
              imageUrl: card.imageUrl,
            }

            if (STORAGE.test(card.title)) {
              if (card.priceLkr == null) continue
              found.push({
                shop: SHOP,
                sourceUrl: card.url,
                rawTitle: card.title,
                rawPriceText: `LKR ${card.priceLkr}`,
                payload: {
                  ...base,
                  externalId: card.id,
                  priceLkr: card.priceLkr,
                  listPriceLkr: card.listPriceLkr,
                  inStock: card.inStock,
                },
              })
              continue
            }

            // A model with storage as a variant: the product page has them.
            const pageRes = await get(card.url)
            if (pageRes.status !== 200) {
              log(`  ${card.url}: HTTP ${pageRes.status}, skipped`)
              continue
            }
            for (const v of pickPerStorage(parseProductPage(pageRes.body))) {
              if (found.length >= cap) break
              found.push({
                shop: SHOP,
                sourceUrl: card.url,
                rawTitle: v.storage ? `${card.title} ${v.storage}` : v.name || card.title,
                rawPriceText: `LKR ${v.priceLkr}`,
                payload: {
                  ...base,
                  externalId: v.id,
                  sku: v.sku,
                  priceLkr: v.priceLkr,
                  listPriceLkr: v.listPriceLkr,
                  inStock: card.inStock && v.inStock,
                  variant: v.storage ? { Storage: v.storage } : {},
                  variantName: v.name,
                },
              })
            }
          }
        }
        rows.push(...found)
        log(`  ${category} (${path}): ${found.length} rows`)
      }
    }
    return rows
  },
}
