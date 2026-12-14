import * as cheerio from 'cheerio'

import { parseLkr, politeGet } from '@/lib/http'

import type { Category, ScrapeOptions, ScrapedRow, Scraper } from './types'
import { assertNotBlocked, decodeEntities } from './woocommerce'

/**
 * singersl.com — Singer, a custom (Laravel) shop with no product API.
 * robots.txt allows the category pages (it only disallows `/*?category`).
 *
 * The smartphone category is server-rendered, 20 cards a page, `?page=N`. A
 * card carries everything a row needs: the full name in the image alt (the
 * visible name is cut short with "..."), the selling price, the struck price
 * when discounted, the product code, and an add-to-cart link when the phone can
 * be bought online. Cards without one show "Find in Store", which may or may
 * not mean a branch has it, so their stock is left unknown. Names carry RAM,
 * storage and colour ("Samsung Galaxy A08 (6GB / 128GB) (Navy Blue)"), which
 * the normalizer already reads.
 */

const BASE = 'https://www.singersl.com'
const SHOP = 'singersl.com'

const LISTINGS: Partial<Record<Category, string>> = {
  phones: '/products/electronics/mobile-phones/smart-phone',
}
const CATEGORIES = Object.keys(LISTINGS) as Category[]

const NOT_NEW = /\b(open[\s-]*box|used|refurb(?:ished)?|pre[\s-]*owned|b[\s-]*grade)\b/i

export type SingerCard = {
  id: string | null
  code: string | null
  title: string
  url: string
  priceLkr: number | null
  listPriceLkr: number | null
  inStock: boolean | null
  imageUrl: string | null
}

/** The cards on one listing page, and the highest page number it links to. */
export function parseListing(html: string): { cards: SingerCard[]; lastPage: number } {
  const $ = cheerio.load(html)
  const cards: SingerCard[] = []
  $('.productfilter').each((_, el) => {
    const card = $(el)
    const link = card.find('a[href*="/product/"]').first().attr('href')
    const img = card.find('img').first()
    const title = decodeEntities(img.attr('alt') || img.attr('title') || card.find('.product__name').text())
      .replace(/\s+/g, ' ')
      .trim()
    if (!link || !title) return

    const priceEl = card.find('.product__price .price').first()
    const struck = priceEl.find('.strikeout').first().text() || card.find('.strikeout').first().text()
    const cart = card.find('.add-to-cart-link').first()
    cards.push({
      id: cart.attr('data-id') ?? null,
      code: card.find('.product__code').first().text().trim() || null,
      title,
      url: new URL(link, BASE).href,
      // The selling price is the span's own text; the struck price is a child.
      priceLkr: parseLkr(priceEl.clone().children().remove().end().text()),
      listPriceLkr: struck ? parseLkr(struck) : null,
      inStock: cart.length ? true : null,
      imageUrl: img.attr('src') ?? null,
    })
  })

  let lastPage = 1
  $('a[href*="page="]').each((_, el) => {
    const n = Number((($(el).attr('href') ?? '').match(/[?&]page=(\d+)/) ?? [])[1])
    if (Number.isInteger(n) && n > lastPage) lastPage = n
  })
  return { cards, lastPage }
}

export const singer: Scraper = {
  shop: SHOP,
  baseUrl: BASE,
  categories: CATEGORIES,

  async scrape(opts: ScrapeOptions = {}) {
    const log = opts.log ?? (() => {})
    const wanted = opts.categories?.length ? opts.categories : CATEGORIES
    const cap = opts.maxProducts ?? Infinity
    const maxPages = opts.maxPages ?? 30
    const rows: ScrapedRow[] = []

    for (const category of wanted) {
      const path = LISTINGS[category]
      if (!path) continue
      const found: ScrapedRow[] = []
      const seen = new Set<string>()
      let lastPage = 1
      for (let page = 1; page <= Math.min(lastPage, maxPages) && found.length < cap; page++) {
        const url = new URL(page > 1 ? `${path}?page=${page}` : path, BASE).href
        const res = await politeGet(url)
        assertNotBlocked(SHOP, res.status, url)
        if (res.status !== 200) {
          log(`  ${path} page ${page}: HTTP ${res.status}, stopping`)
          break
        }
        const parsed = parseListing(res.body)
        lastPage = Math.max(lastPage, parsed.lastPage)
        if (!parsed.cards.length) break

        for (const card of parsed.cards) {
          if (found.length >= cap) break
          if (seen.has(card.url) || card.priceLkr == null || NOT_NEW.test(card.title)) continue
          seen.add(card.url)
          found.push({
            shop: SHOP,
            sourceUrl: card.url,
            rawTitle: card.title,
            rawPriceText: `LKR ${card.priceLkr}`,
            payload: {
              category,
              retailerCategory: path,
              externalId: card.id,
              sku: card.code,
              brand: null,
              priceLkr: card.priceLkr,
              listPriceLkr: card.listPriceLkr,
              inStock: card.inStock,
              imageUrl: card.imageUrl,
            },
          })
        }
      }
      rows.push(...found)
      log(`  ${category} (${path}): ${found.length} rows`)
    }
    return rows
  },
}
