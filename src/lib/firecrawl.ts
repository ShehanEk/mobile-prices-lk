import { politeGet, type FetchResult } from './http'

/**
 * Reading a shop that blocks us, through Firecrawl (firecrawl.dev).
 *
 * Only shops that opt in (`firecrawlFallback` in their config) use it, and only
 * after a direct request has come back 403 or 429. The key comes from
 * FIRECRAWL_API_KEY; without it those shops fail as they always did.
 */

const ENDPOINT = 'https://api.firecrawl.dev/v2/scrape'

/**
 * Most Firecrawl pages one shop may use in one run (1 credit each). A guard
 * against a paging bug draining the plan, set well above what a shop needs.
 */
export const MAX_FIRECRAWL_PAGES = 200

const isBlocked = (status: number) => status === 403 || status === 429

type FirecrawlResponse = {
  success?: boolean
  error?: string
  data?: { rawHtml?: string; metadata?: { statusCode?: number; url?: string } }
}

/** One page through Firecrawl: the shop's own status and body. Throws if Firecrawl itself fails. */
export async function firecrawlGet(url: string, apiKey: string): Promise<FetchResult> {
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    // maxAge 0: prices must be today's, never Firecrawl's cached copy.
    body: JSON.stringify({
      url,
      formats: ['rawHtml'],
      onlyMainContent: false,
      maxAge: 0,
      storeInCache: false,
      proxy: 'basic',
      timeout: 90_000,
    }),
    signal: AbortSignal.timeout(120_000),
  })

  const parsed = (await res.json().catch(() => ({}))) as FirecrawlResponse
  const status = parsed.data?.metadata?.statusCode
  if (!res.ok || !parsed.success || typeof parsed.data?.rawHtml !== 'string' || typeof status !== 'number') {
    throw new Error(`Firecrawl: HTTP ${res.status} for ${url}: ${parsed.error ?? 'no page returned'}`)
  }
  return { status, body: parsed.data.rawHtml, cookie: null, url: parsed.data.metadata?.url ?? url }
}

type Deps = {
  direct?: (url: string) => Promise<FetchResult>
  viaFirecrawl?: (url: string, apiKey: string) => Promise<FetchResult>
  apiKey?: string
  maxPages?: number
}

/**
 * A `get` for one run of one shop: direct until the shop blocks us, then
 * Firecrawl for the rest of the run, so a blocking shop is not asked twice.
 */
export function createFallbackGet(shop: string, log: (msg: string) => void, deps: Deps = {}) {
  const direct = deps.direct ?? politeGet
  const viaFirecrawl = deps.viaFirecrawl ?? firecrawlGet
  const apiKey = deps.apiKey ?? process.env.FIRECRAWL_API_KEY?.trim()
  const maxPages = deps.maxPages ?? MAX_FIRECRAWL_PAGES
  let blocked = false
  let pages = 0

  return async (url: string): Promise<FetchResult> => {
    if (!blocked) {
      const res = await direct(url)
      if (!isBlocked(res.status) || !apiKey) return res
      log(`  ${shop}: HTTP ${res.status} directly, reading through Firecrawl`)
      blocked = true
    }
    if (pages >= maxPages) throw new Error(`${shop}: over ${maxPages} Firecrawl pages in one run, stopping`)
    pages++
    return viaFirecrawl(url, apiKey as string)
  }
}
