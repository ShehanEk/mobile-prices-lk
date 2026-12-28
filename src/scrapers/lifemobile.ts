import { createWooScraper } from './woocommerce'

/** lifemobile.lk — "Mobile Phones" (term 252). robots.txt allows all.
 * Blocks us (403), so it is read through Firecrawl when it does. */
export const lifemobile = createWooScraper({
  shop: 'lifemobile.lk',
  baseUrl: 'https://lifemobile.lk',
  categoryIds: { phones: { id: 252, label: 'Mobile Phones' } },
  firecrawlFallback: true,
})
