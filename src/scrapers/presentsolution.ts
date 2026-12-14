import { createWooScraper } from './woocommerce'

/** presentsolution.lk — "Mobile Phones" (term 352), about 81 products. robots.txt
 * allows the Store API. The other "Mobile Phones" term (411) sits under
 * "Pre-Owned" (410) and is not taken. */
export const presentsolution = createWooScraper({
  shop: 'presentsolution.lk',
  baseUrl: 'https://presentsolution.lk',
  categoryIds: { phones: { id: 352, label: 'Mobile Phones' } },
})
