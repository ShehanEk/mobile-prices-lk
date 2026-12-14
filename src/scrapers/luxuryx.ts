import { createJsonLdScraper } from './jsonld'

/** luxuryx.lk — Apple only, a custom (Laravel) site with no product API.
 * robots.txt allows all. The iPhone listing links about ten model pages; each
 * carries a JSON-LD ProductGroup with one Product per colour and storage
 * ("iPhone 16 - iPhone 16 128GB Pink"), priced, with stock. Its "used items"
 * page is skipped. */
export const luxuryx = createJsonLdScraper({
  shop: 'luxuryx.lk',
  baseUrl: 'https://luxuryx.lk',
  listings: { phones: '/iphone-price-in-sri-lanka' },
  brand: 'Apple',
})
