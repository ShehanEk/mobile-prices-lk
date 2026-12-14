import { banana } from './banana'
import { celltronics } from './celltronics'
import { doctormobile } from './doctormobile'
import { francium } from './francium'
import { geniusmobile } from './geniusmobile'
import { greenware } from './greenware'
import { idealz } from './idealz'
import { lifemobile } from './lifemobile'
import { luxuryx } from './luxuryx'
import { presentsolution } from './presentsolution'
import { simplytek } from './simplytek'
import type { Scraper } from './types'

export const scrapers: Record<string, Scraper> = {
  'lifemobile.lk': lifemobile,
  'celltronics.lk': celltronics,
  'geniusmobile.lk': geniusmobile,
  'banana.lk': banana,
  'idealz.lk': idealz,
  'doctormobile.lk': doctormobile,
  'greenware.lk': greenware,
  'presentsolution.lk': presentsolution,
  'simplytek.lk': simplytek,
  'francium.lk': francium,
  'luxuryx.lk': luxuryx,
}

export const shopKeys = Object.keys(scrapers)

export function getScraper(shop: string): Scraper {
  const scraper = scrapers[shop]
  if (!scraper) {
    throw new Error(`Unknown shop "${shop}". Known: ${shopKeys.join(', ')}`)
  }
  return scraper
}

export * from './types'
