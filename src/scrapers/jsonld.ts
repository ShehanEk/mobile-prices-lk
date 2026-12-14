import * as cheerio from 'cheerio'

import { politeGet } from '@/lib/http'

import type { Category, ScrapeOptions, ScrapedRow, Scraper } from './types'
import { assertNotBlocked, decodeEntities } from './woocommerce'

/**
 * Shops with no product API whose product pages carry schema.org JSON-LD:
 * a `ProductGroup` with one `Product` per variant (luxuryx.lk), or a plain
 * `Product`. A listing page gives the product links; each product page gives
 * names, prices and stock. Rows follow the other scrapers: colours share a
 * price and merge into one row per storage, used stock is dropped, and a 403
 * or 429 stops the shop.
 */

export type JsonLdConfig = {
  shop: string
  baseUrl: string
  /** Canonical category → listing page path(s) that link to the product pages. */
  listings: Partial<Record<Category, string | string[]>>
  /** Put this brand in front of names that lack it ("iPhone 17" → "Apple iPhone 17"). */
  brand?: string
}

export type LdVariant = {
  name: string
  sku: string | null
  priceLkr: number | null
  inStock: boolean | null
  imageUrl: string | null
}

export type LdProduct = {
  name: string
  url: string
  variants: LdVariant[]
}

const NOT_NEW = /\b(open[\s-]*box|used|refurb(?:ished)?|pre[\s-]*owned|b[\s-]*grade)\b/i
const STORAGE = /\b\d+\s*(?:GB|TB)\b(?![\s/]*RAM)/i

type Offer = { price?: unknown; lowPrice?: unknown; availability?: string; url?: string }
type LdNode = {
  '@type'?: string | string[]
  name?: string
  sku?: string | number
  image?: unknown
  offers?: Offer | Offer[]
  hasVariant?: LdNode[]
  '@graph'?: LdNode[]
}

const isType = (node: LdNode, type: string) => [node['@type'] ?? []].flat().includes(type)

const price = (value: unknown): number | null => {
  const n = typeof value === 'number' ? value : typeof value === 'string' ? Number(value.replace(/,/g, '')) : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

/** InStock and LimitedAvailability can be bought; anything else named cannot. */
const stock = (availability: string | undefined): boolean | null =>
  availability ? /InStock|LimitedAvailability|InStoreOnly|OnlineOnly/i.test(availability) : null

const image = (value: unknown): string | null => {
  const first = [value ?? []].flat()[0]
  if (typeof first === 'string') return first
  if (first && typeof first === 'object' && typeof (first as { url?: unknown }).url === 'string') return (first as { url: string }).url
  return null
}

function nodesIn(html: string): LdNode[] {
  const $ = cheerio.load(html)
  const nodes: LdNode[] = []
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed: unknown = JSON.parse($(el).text())
      for (const item of [parsed].flat()) {
        if (!item || typeof item !== 'object') continue
        const node = item as LdNode
        nodes.push(node, ...(node['@graph'] ?? []))
      }
    } catch {
      // A broken block on a shop's page is not ours to fix; read the others.
    }
  })
  return nodes
}

function toVariant(node: LdNode, fallbackName: string): LdVariant {
  const offer = [node.offers ?? []].flat()[0] ?? {}
  return {
    name: decodeEntities(node.name ?? fallbackName).trim(),
    sku: node.sku != null && String(node.sku).trim() ? String(node.sku).trim() : null,
    priceLkr: price(offer.price) ?? price(offer.lowPrice),
    inStock: stock(offer.availability),
    imageUrl: image(node.image),
  }
}

/**
 * The page's product, or null when it has none. A page can also carry a
 * featured product of another page (luxuryx.lk's home page shows one), so the
 * product's own offer URL is kept: the caller de-duplicates on it.
 */
export function productFromPage(html: string, pageUrl: string): LdProduct | null {
  const nodes = nodesIn(html)
  const group = nodes.find((n) => isType(n, 'ProductGroup'))
  const node = group ?? nodes.find((n) => isType(n, 'Product'))
  if (!node?.name) return null

  const name = decodeEntities(node.name).trim()
  const offerUrl = [node.offers ?? []].flat()[0]?.url
  const variants = group?.hasVariant?.length ? group.hasVariant.map((v) => toVariant(v, name)) : [toVariant(node, name)]
  return { name, url: offerUrl || pageUrl, variants }
}

/** Same-origin links in the listing's main content, the listing itself left out. */
export function linksFromListing(html: string, listingUrl: string): string[] {
  const $ = cheerio.load(html)
  const scope = $('main').length ? $('main') : $('body')
  const base = new URL(listingUrl)
  const seen = new Set<string>()
  scope.find('a[href]').each((_, el) => {
    try {
      const url = new URL($(el).attr('href') ?? '', base)
      url.hash = ''
      url.search = ''
      if (url.origin !== base.origin || url.pathname === '/' || url.href === base.href.replace(/[?#].*$/, '')) return
      if (NOT_NEW.test(url.pathname.replace(/[-_/]/g, ' '))) return
      seen.add(url.href)
    } catch {
      // Not a URL ("javascript:void(0)"), skip it.
    }
  })
  return [...seen]
}

/**
 * Variants grouped by storage, so colours merge. A variant naming no storage
 * is its own group: more rows, never a wrong merge.
 */
export function groupByStorage(product: LdProduct): { storage: string | null; variants: LdVariant[] }[] {
  const groups = new Map<string, { storage: string | null; variants: LdVariant[] }>()
  for (const v of product.variants) {
    const storage = v.name.match(STORAGE)?.[0].replace(/\s+/g, '').toUpperCase() ?? null
    const key = storage ?? `variant:${v.sku ?? v.name}:${groups.size}`
    const group = groups.get(key) ?? { storage, variants: [] }
    group.variants.push(v)
    groups.set(key, group)
  }
  return [...groups.values()]
}

export function rowTitle(product: LdProduct, storage: string | null, variant: LdVariant, brand?: string): string {
  const base = storage ? `${product.name} ${storage}` : variant.name
  return brand && !base.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${base}` : base
}

export function createJsonLdScraper(config: JsonLdConfig): Scraper {
  const categories = Object.keys(config.listings) as Category[]

  return {
    shop: config.shop,
    baseUrl: config.baseUrl,
    categories,

    async scrape(opts: ScrapeOptions = {}) {
      const log = opts.log ?? (() => {})
      const wanted = opts.categories?.length ? opts.categories : categories
      const cap = opts.maxProducts ?? Infinity
      const rows: ScrapedRow[] = []

      const get = async (url: string) => {
        const res = await politeGet(url)
        assertNotBlocked(config.shop, res.status, url)
        return res
      }

      for (const category of wanted) {
        for (const path of [config.listings[category] ?? []].flat()) {
          const listingUrl = new URL(path, config.baseUrl).href
          const listing = await get(listingUrl)
          if (listing.status !== 200) {
            log(`  ${path}: HTTP ${listing.status}, stopping`)
            continue
          }
          const found: ScrapedRow[] = []
          const done = new Set<string>()
          for (const url of linksFromListing(listing.body, listingUrl)) {
            if (found.length >= cap) break
            const page = await get(url)
            if (page.status !== 200) {
              log(`  ${url}: HTTP ${page.status}, skipped`)
              continue
            }
            const product = productFromPage(page.body, url)
            if (!product || done.has(product.url) || NOT_NEW.test(product.name)) continue
            done.add(product.url)

            for (const { storage, variants } of groupByStorage(product)) {
              if (found.length >= cap) break
              const priced = variants.filter((v) => v.priceLkr != null)
              const picked = priced.find((v) => v.inStock === true) ?? priced[0]
              if (!picked) continue
              found.push({
                shop: config.shop,
                sourceUrl: product.url,
                rawTitle: rowTitle(product, storage, picked, config.brand),
                rawPriceText: `LKR ${picked.priceLkr}`,
                payload: {
                  category,
                  retailerCategory: path,
                  externalId: picked.sku,
                  brand: config.brand ?? null,
                  priceLkr: picked.priceLkr,
                  inStock: picked.inStock,
                  imageUrl: picked.imageUrl,
                  sku: picked.sku,
                  variant: storage ? { Storage: storage } : {},
                  variantName: picked.name,
                },
              })
            }
          }
          rows.push(...found)
          log(`  ${category} (${path}): ${found.length} rows`)
        }
      }
      return rows
    },
  }
}
