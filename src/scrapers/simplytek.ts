import { createShopifyScraper } from './shopify'

/** simplytek.lk — Shopify, collection "mobile-phones" (about 200 products,
 * feature phones included; normalize drops what is not a smartphone).
 * robots.txt allows products.json. Variant options are "8GB RAM 256GB ROM"
 * and a colour. The site lives on www.; the bare domain redirects. */
export const simplytek = createShopifyScraper({
  shop: 'simplytek.lk',
  baseUrl: 'https://www.simplytek.lk',
  collections: { phones: 'mobile-phones' },
})
