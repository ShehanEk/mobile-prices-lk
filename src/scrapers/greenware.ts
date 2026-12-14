import { createWooScraper } from './woocommerce'

/** greenware.lk — "Mobile Phones" (term 115), about 576 products. robots.txt
 * allows all. Its pre-owned shelf (888) sits under 115 and is dropped by
 * `isNotNew`. The site lives on www.; the bare domain redirects. */
export const greenware = createWooScraper({
  shop: 'greenware.lk',
  baseUrl: 'https://www.greenware.lk',
  categoryIds: { phones: { id: 115, label: 'Mobile Phones' } },
})
