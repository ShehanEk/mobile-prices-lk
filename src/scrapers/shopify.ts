import { createFallbackGet } from '@/lib/firecrawl'
import { politeGet } from '@/lib/http'

import type { Category, ScrapeOptions, ScrapedRow, Scraper } from './types'
import { assertNotBlocked, decodeEntities, variantTitle } from './woocommerce'

/**
 * Shopify shops, read one of two ways:
 *
 * - `json` (the default): the storefront's own `/collections/<handle>/products.json`,
 *   250 products a page, every variant with its price and stock. One request
 *   per page for the whole collection.
 * - `html`: for shops whose robots.txt disallows `products.json` (francium.lk).
 *   The collection page gives the product handles, then each product page is
 *   read for the variant list the theme embeds as JSON (`data-variants`), or
 *   failing that the `var meta` block Shopify's analytics put on every product
 *   page, with JSON-LD offers for stock. One request per product.
 *
 * Rows follow the WooCommerce scraper's rules: colours share a price and merge
 * into one row; a warranty option goes to `warrantyText`, not the title; used
 * and open-box stock is dropped. A 403 or 429 stops the shop.
 */

export type ShopifyConfig = {
  shop: string
  baseUrl: string
  /** Canonical category → collection handle, or several. */
  collections: Partial<Record<Category, string | string[]>>
  mode?: 'json' | 'html'
  /**
   * Keep only products whose Shopify product type matches. For shops whose
   * phone collection also holds accessories (francium.lk's iPhone collection
   * carries AirPods and chargers). Products with no type are kept when unset.
   */
  productTypes?: RegExp
  /** Put the vendor in front of titles that lack it ("iPhone 17" → "Apple iPhone 17"). */
  vendorIsBrand?: boolean
  /**
   * A warranty word some product names carry instead of an option
   * (francium.lk: "iPhone 18 Pro Max GNEXT", while its iPhone 17 has a
   * Warranty option "Gnext"). Taken out of the title and used as
   * `warrantyText` when the row has no warranty option.
   */
  titleWarranty?: RegExp
  /** Read through Firecrawl once the shop answers 403 or 429 (src/lib/firecrawl.ts). */
  firecrawlFallback?: boolean
}

/** The title without the warranty word, and the word, if `pattern` finds one. */
export function splitTitleWarranty(title: string, pattern: RegExp | undefined): { title: string; warranty: string | null } {
  const match = pattern ? title.match(pattern) : null
  if (!match || match.index == null) return { title, warranty: null }
  const rest = (title.slice(0, match.index) + title.slice(match.index + match[0].length)).replace(/\s+/g, ' ').trim()
  return { title: rest, warranty: match[0].trim() }
}

/** One variant, from either source, prices already in rupees. */
export type ShopifyVariant = {
  id: number
  options: string[]
  priceLkr: number | null
  listPriceLkr: number | null
  available: boolean | null
  sku: string | null
}

/** One product, from either source. */
export type ShopifyProduct = {
  id: number
  handle: string
  title: string
  vendor: string | null
  productType: string | null
  tags: string[]
  optionNames: string[]
  variants: ShopifyVariant[]
  imageUrl: string | null
}

const PER_PAGE = 250
const COLOUR = /colou?r/i
const NOT_NEW = /\b(open[\s-]*box|used|refurb(?:ished)?|pre[\s-]*owned|b[\s-]*grade)\b/i

const num = (value: unknown): number | null => {
  const n = typeof value === 'string' ? Number(value) : typeof value === 'number' ? value : NaN
  return Number.isFinite(n) && n > 0 ? n : null
}

/* ---------- json mode ---------- */

type JsonProduct = {
  id: number
  title: string
  handle: string
  vendor?: string
  product_type?: string
  tags?: string[] | string
  options?: { name?: string; position?: number }[]
  images?: { src?: string }[]
  variants?: {
    id: number
    option1?: string | null
    option2?: string | null
    option3?: string | null
    price?: string
    compare_at_price?: string | null
    available?: boolean
    sku?: string | null
  }[]
}

/** A `products.json` product. Prices there are rupee strings ("56999.00"). */
export function fromJson(p: JsonProduct): ShopifyProduct {
  return {
    id: p.id,
    handle: p.handle,
    title: decodeEntities(p.title ?? '').trim(),
    vendor: p.vendor?.trim() || null,
    productType: p.product_type?.trim() || null,
    tags: Array.isArray(p.tags) ? p.tags : typeof p.tags === 'string' ? p.tags.split(',').map((t) => t.trim()) : [],
    optionNames: [...(p.options ?? [])]
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map((o) => o.name ?? ''),
    imageUrl: p.images?.[0]?.src ?? null,
    variants: (p.variants ?? []).map((v) => ({
      id: v.id,
      options: [v.option1, v.option2, v.option3].filter((o): o is string => typeof o === 'string'),
      priceLkr: num(v.price),
      listPriceLkr: num(v.compare_at_price),
      available: typeof v.available === 'boolean' ? v.available : null,
      sku: v.sku || null,
    })),
  }
}

/* ---------- html mode ---------- */

/** Product handles linked from a collection page, in page order. */
export function handlesFromCollection(html: string): string[] {
  const seen = new Set<string>()
  for (const m of html.matchAll(/\/products\/([a-z0-9][a-z0-9-]*)/gi)) seen.add(m[1].toLowerCase())
  return [...seen]
}

function jsonScript(html: string, attribute: string): unknown {
  const m = html.match(new RegExp(`<script[^>]*\\b${attribute}\\b[^>]*>([\\s\\S]*?)</script>`, 'i'))
  if (!m) return null
  try {
    return JSON.parse(m[1])
  } catch {
    return null
  }
}

/** The `var meta = {...};` block Shopify's analytics put on product pages. */
function analyticsMeta(html: string): {
  product?: { id?: number; vendor?: string; type?: string; variants?: { id: number; price?: number; name?: string; public_title?: string | null; sku?: string | null }[] }
} | null {
  const m = html.match(/var meta = (\{[\s\S]*?\});\s*\n/)
  if (!m) return null
  try {
    return JSON.parse(m[1])
  } catch {
    return null
  }
}

type LdOffer = { price?: number | string; availability?: string; url?: string; sku?: string }

function productLd(html: string): { name?: string; offers?: LdOffer | LdOffer[]; image?: unknown } | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed: unknown = JSON.parse(m[1])
      const items = Array.isArray(parsed) ? parsed : [parsed]
      const product = items.find(
        (i): i is Record<string, unknown> => typeof i === 'object' && i !== null && (i as { '@type'?: unknown })['@type'] === 'Product',
      )
      if (product) return product as { name?: string; offers?: LdOffer | LdOffer[] }
    } catch {
      // A theme's broken JSON-LD block is not ours to fix; try the next one.
    }
  }
  return null
}

/**
 * A product page. Null when the page carries no variants: Shopify keeps pages
 * up for products the shop has taken off sale (francium.lk's iPhone 14), and
 * those have nothing to price.
 */
export function fromProductPage(html: string, handle: string): ShopifyProduct | null {
  const meta = analyticsMeta(html)?.product
  const ld = productLd(html)
  const offers = [ld?.offers ?? []].flat()
  const stockById = new Map<number, boolean>()
  for (const o of offers) {
    const id = Number(o.url?.match(/[?&]variant=(\d+)/)?.[1])
    if (id && o.availability) stockById.set(id, /InStock|LimitedAvailability/i.test(o.availability))
  }

  type ThemeVariant = {
    id: number
    options?: string[]
    price?: number
    compare_at_price?: number | null
    available?: boolean
    sku?: string | null
  }
  const theme = jsonScript(html, 'data-variants')
  let variants: ShopifyVariant[]
  if (Array.isArray(theme) && theme.length > 0) {
    // Theme JSON prices are cents, as Liquid's `variants | json` gives them.
    variants = (theme as ThemeVariant[]).map((v) => ({
      id: v.id,
      options: v.options ?? [],
      priceLkr: num(v.price) != null ? (v.price as number) / 100 : null,
      listPriceLkr: num(v.compare_at_price) != null ? (v.compare_at_price as number) / 100 : null,
      available: typeof v.available === 'boolean' ? v.available : (stockById.get(v.id) ?? null),
      sku: v.sku || null,
    }))
  } else {
    variants = (meta?.variants ?? []).map((v) => ({
      id: v.id,
      options: (v.public_title ?? '').split(' / ').map((s) => s.trim()).filter(Boolean),
      priceLkr: num(v.price) != null ? (v.price as number) / 100 : null,
      listPriceLkr: null,
      available: stockById.get(v.id) ?? null,
      sku: v.sku || null,
    }))
  }
  if (variants.length === 0) return null

  // Option names are not in the variant JSON. Themes that emit them put them
  // beside the selected variant: "options": [{"name": "Color", "value": ...}].
  const optionNames = [
    ...(html.match(/"options"\s*:\s*\[((?:\s*\{\s*"name"\s*:\s*"[^"]*"\s*,\s*"value"\s*:\s*"[^"]*"\s*\}\s*,?)+)\]/)?.[1] ?? '')
      .matchAll(/"name"\s*:\s*"([^"]*)"/g),
  ].map((m) => m[1])

  const metaName = meta?.variants?.[0]?.name
  const metaTitle =
    metaName && meta?.variants?.[0]?.public_title
      ? metaName.slice(0, -(` - ${meta.variants[0].public_title}`.length))
      : metaName
  const title = decodeEntities(ld?.name ?? metaTitle ?? handle).trim()
  const image = [ld?.image ?? []].flat()[0]

  return {
    id: meta?.id ?? 0,
    handle,
    title,
    vendor: meta?.vendor?.trim() || null,
    productType: meta?.type?.trim() || null,
    tags: [],
    optionNames,
    variants,
    imageUrl: typeof image === 'string' ? image : null,
  }
}

/* ---------- rows ---------- */

export type ShopifyGroup = { attrs: Record<string, string>; variants: ShopifyVariant[] }

/**
 * Variants grouped by every option except colour, as the Woo scraper does.
 * Without option names, nothing is known to be a colour, so each variant is
 * its own group: more rows, never a wrong merge.
 */
export function shopifyGroups(product: ShopifyProduct): ShopifyGroup[] {
  const groups = new Map<string, ShopifyGroup>()
  for (const v of product.variants) {
    const attrs: Record<string, string> = {}
    v.options.forEach((value, i) => {
      const name = product.optionNames[i] || `Option ${i + 1}`
      // "Default Title" is Shopify's placeholder for a product with no options.
      if (COLOUR.test(name) || /^default title$/i.test(value)) return
      attrs[name] = value
    })
    const key = JSON.stringify(Object.entries(attrs))
    const group = groups.get(key) ?? { attrs, variants: [] }
    group.variants.push(v)
    groups.set(key, group)
  }
  return [...groups.values()]
}

/** The first buyable variant with a price, else the first with a price. */
export function pickVariant(variants: ShopifyVariant[]): ShopifyVariant | null {
  const priced = variants.filter((v) => v.priceLkr != null)
  return priced.find((v) => v.available === true) ?? priced[0] ?? null
}

export function isNotNewShopify(product: ShopifyProduct): boolean {
  return NOT_NEW.test(product.title) || product.tags.some((t) => NOT_NEW.test(t))
}

export function productTitle(product: ShopifyProduct, vendorIsBrand: boolean): string {
  const vendor = product.vendor
  if (vendorIsBrand && vendor && !product.title.toLowerCase().includes(vendor.toLowerCase())) {
    return `${vendor} ${product.title}`
  }
  return product.title
}

export function createShopifyScraper(config: ShopifyConfig): Scraper {
  const mode = config.mode ?? 'json'
  const categories = Object.keys(config.collections) as Category[]

  function toRows(product: ShopifyProduct, category: Category, collection: string): ScrapedRow[] {
    const named = splitTitleWarranty(productTitle(product, config.vendorIsBrand ?? false), config.titleWarranty)
    const title = named.title
    const url = `${config.baseUrl}/products/${product.handle}`
    const rows: ScrapedRow[] = []
    for (const group of shopifyGroups(product)) {
      const picked = pickVariant(group.variants)
      if (!picked) continue
      const warranty =
        Object.entries(group.attrs).find(([name]) => /warrant/i.test(name))?.[1] ?? named.warranty
      rows.push({
        shop: config.shop,
        sourceUrl: url,
        rawTitle: variantTitle(title, group.attrs),
        rawPriceText: picked.priceLkr != null ? `LKR ${picked.priceLkr}` : null,
        payload: {
          category,
          retailerCategory: product.productType ? `${collection} (${product.productType})` : collection,
          externalId: String(picked.id),
          productId: String(product.id),
          variationUrl: `${url}?variant=${picked.id}`,
          brand: config.vendorIsBrand ? product.vendor : null,
          priceLkr: picked.priceLkr,
          listPriceLkr: picked.listPriceLkr,
          inStock: picked.available,
          imageUrl: product.imageUrl,
          sku: picked.sku,
          variant: group.attrs,
          warrantyText: warranty,
        },
      })
    }
    return rows
  }

  const keep = (product: ShopifyProduct) =>
    product.title.length > 0 &&
    !isNotNewShopify(product) &&
    (!config.productTypes || (product.productType != null && config.productTypes.test(product.productType)))

  return {
    shop: config.shop,
    baseUrl: config.baseUrl,
    categories,

    async scrape(opts: ScrapeOptions = {}) {
      const log = opts.log ?? (() => {})
      const wanted = opts.categories?.length ? opts.categories : categories
      const maxPages = opts.maxPages ?? Infinity
      const cap = opts.maxProducts ?? Infinity
      const rows: ScrapedRow[] = []

      const fetchPage = config.firecrawlFallback ? createFallbackGet(config.shop, log) : politeGet
      const get = async (url: string) => {
        const res = await fetchPage(url)
        assertNotBlocked(config.shop, res.status, url)
        return res
      }

      for (const category of wanted) {
        for (const collection of [config.collections[category] ?? []].flat()) {
          const found: ScrapedRow[] = []
          const seen = new Set<string>()

          for (let page = 1; page <= maxPages && found.length < cap; page++) {
            if (mode === 'json') {
              const url = `${config.baseUrl}/collections/${collection}/products.json?limit=${PER_PAGE}&page=${page}`
              const res = await get(url)
              if (res.status !== 200) {
                log(`  ${collection}: HTTP ${res.status} on page ${page}, stopping`)
                break
              }
              let batch: JsonProduct[]
              try {
                const parsed = JSON.parse(res.body) as { products?: JsonProduct[] }
                batch = Array.isArray(parsed.products) ? parsed.products : []
              } catch {
                log(`  ${collection}: page ${page} was not JSON, stopping`)
                break
              }
              const before = seen.size
              for (const raw of batch) {
                if (seen.has(raw.handle)) continue
                seen.add(raw.handle)
                const product = fromJson(raw)
                if (keep(product)) found.push(...toRows(product, category, collection))
                if (found.length >= cap) break
              }
              // A short page ends it; a page with nothing new guards against a
              // server that ignores `page`.
              if (batch.length < PER_PAGE || seen.size === before) break
            } else {
              const url = `${config.baseUrl}/collections/${collection}${page > 1 ? `?page=${page}` : ''}`
              const res = await get(url)
              if (res.status !== 200) {
                log(`  ${collection}: HTTP ${res.status} on page ${page}, stopping`)
                break
              }
              // Themes that show the whole collection on one page answer
              // ?page=2 with the same list, so stop when a page adds nothing.
              const fresh = handlesFromCollection(res.body).filter((h) => !seen.has(h))
              if (fresh.length === 0) break
              for (const handle of fresh) {
                seen.add(handle)
                if (found.length >= cap) break
                const page = await get(`${config.baseUrl}/products/${handle}`)
                if (page.status !== 200) {
                  log(`  ${handle}: HTTP ${page.status}, skipped`)
                  continue
                }
                const product = fromProductPage(page.body, handle)
                if (product && keep(product)) found.push(...toRows(product, category, collection))
              }
            }
          }

          const kept = found.slice(0, cap)
          rows.push(...kept)
          log(`  ${category} (${collection}): ${kept.length} rows`)
        }
      }
      return rows
    },
  }
}
