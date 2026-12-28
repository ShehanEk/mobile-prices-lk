import { createShopifyScraper } from './shopify'

/** simplytek.lk — Shopify, collection "mobile-phones" (about 200 products,
 * feature phones included; normalize drops what is not a smartphone).
 * robots.txt allows products.json. Variant options are "8GB RAM 256GB ROM"
 * and a colour. The site lives on www.; the bare domain redirects.
 * Blocks GitHub's runners (403 since 2026-12-20), so it falls back to Firecrawl. */
export const simplytek = createShopifyScraper({
  shop: 'simplytek.lk',
  baseUrl: 'https://www.simplytek.lk',
  collections: { phones: 'mobile-phones' },
  firecrawlFallback: true,
})
