import { createShopifyScraper } from './shopify'

/** francium.lk — Shopify, Apple only. robots.txt disallows products.json and
 * /products/*.json, so this reads the iPhone collection page and then each
 * product page (about 25 requests). That collection also holds AirPods and
 * chargers: only types "Mobile Phones" and "Smartphones" are kept. Delisted
 * models still have pages, with no variants, and give no rows. Options are
 * Color / Storage / Warranty ("Gnext"); the iPhone 18 and Duo pages have no
 * warranty option and put "GNEXT" in the product name instead. */
export const francium = createShopifyScraper({
  shop: 'francium.lk',
  baseUrl: 'https://www.francium.lk',
  collections: { phones: 'iphone-price-in-sri-lanka' },
  mode: 'html',
  productTypes: /phone/i,
  vendorIsBrand: true,
  titleWarranty: /\b(?:gnext|genxt|genext)\b/i,
})
