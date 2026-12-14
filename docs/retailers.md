# Retailers

Checked 23 October 2026 from a residential connection, with PCPrice.lk's bot
user agent. **Not yet checked from GitHub's runners** (phase 1 task).

## Launch shops

All six are WordPress + WooCommerce, the Store API
(`/wp-json/wc/store/v1/products`) answers, and robots.txt allows it.

**From GitHub's runners (2026-10-24):** banana.lk and idealz.lk work.
lifemobile.lk, celltronics.lk, geniusmobile.lk and doctormobile.lk answer the
first request with 403 (Cloudflare turning away data-centre addresses); all
four work from a home connection with the same bot user agent. Their
workflows are manual-only; they run nightly from Shehan's PC instead
(`scripts/nightly-home.cmd`, see docs/status.md).

| Shop | Phone category (term id) | robots.txt | Notes |
|---|---|---|---|
| lifemobile.lk | Mobile Phones (252), 1,662 | Allows all; Cloudflare content signal `search=yes, ai-train=no` | Prices carry decimals (69714.29); unresolved: check what the shown price is before launch |
| celltronics.lk | Mobile Phones (62), 449; also "Company Mobile Phones" (5384) | Allows all | `Warranty` is a variation, priced per option |
| geniusmobile.lk | Smartphones (70), 357 | Allows all | Simple products, one per storage; warranty and "TRCSL Approved" in short description |
| banana.lk | Mobile Phones (225), 123 | Allows all but add-to-cart | No warranty field. The phone term (225) includes a tablet (found in the final review); phase 2 handles it |
| idealz.lk | Smartphones (47), 27 | Allows all | Variable iPhones show price 0 on the product, so each variation is priced separately. Store API price 0 on 15 of 52 rows (see first full run) |
| doctormobile.lk | Mobile Phones (4103), 19 | Allows all | `Capacity` attribute "8GB / 256GB"; pre-owned sub-category 7188 must be skipped |

### First full run (2026-10-24)

Dry run, no database, one shop at a time, with variations fetched in batches
by parent (`type=variation&parent=…`). Times before batching in brackets.

- lifemobile.lk: 2,439 rows, 2,344 with a price, 240 s.
- celltronics.lk: 451 rows, 429 with a price, 50 s (1,555 s).
- geniusmobile.lk: 358 rows, 358 with a price, 5.4 s.
- banana.lk: 123 rows, 122 with a price, 7.4 s (183 s). Zero price: Samsung Galaxy S25 Ultra (12GB RAM 256GB).
- idealz.lk: 52 rows, 37 with a price, 7.4 s (188 s). 15 rows have Store API price 0 (iPhone 18 Pro / Pro Max, Galaxy Z Fold 8, Xiaomi 17T, S26 Ultra, a few budget Redmi/Samsung/Blackview).
- doctormobile.lk: 27 rows, 27 with a price, 5.6 s (56 s).

All six together take about 5 minutes a night.

## Added 2026-12-14

Rechecked from Shehan's PC and from a cloud (data-centre) browser on
2026-12-14; neither showed a challenge. Not yet tried with the bot user agent
from Node: the first `workflow_dispatch` run is that test.

| Shop | Phone category (term id) | robots.txt | Notes |
|---|---|---|---|
| greenware.lk (www.) | Mobile Phones (115), 576 | Allows all (only /cgi-bin/) | Pre-Owned (888) sits under 115, dropped by `isNotNew`. Whole-rupee prices |
| presentsolution.lk | Mobile Phones (352), 81 | Standard WordPress (add-to-cart, search) | In October it answered with a "Bot Verification" 403 (see Left out). Its second "Mobile Phones" term (411) is under Pre-Owned (410), not taken |

### Shopify shops (2026-12-14)

Read by `src/scrapers/shopify.ts`. Colours merge into one row per storage, as
with the Woo shops.

| Shop | Collection | robots.txt | Notes |
|---|---|---|---|
| simplytek.lk (www.) | `mobile-phones`, ~200 | Standard Shopify; `products.json` allowed | JSON mode. Options "8GB RAM 256GB ROM" / colour. Has feature phones |
| francium.lk (www.) | `iphone-price-in-sri-lanka`, 24 handles | **Disallows `products.json` and `/products/*.json`** | HTML mode: collection page, then each product page (theme `data-variants` JSON, prices in cents). Apple only; types "Mobile Phones" / "Smartphones" kept, AirPods and chargers dropped. Delisted models have pages with no variants. "Gnext" warranty option |

### JSON-LD shops (2026-12-14)

Read by `src/scrapers/jsonld.ts`: a listing page for links, then each product
page's JSON-LD (`ProductGroup.hasVariant[]` or `Product`).

| Shop | Listing | robots.txt | Notes |
|---|---|---|---|
| luxuryx.lk | `/iphone-price-in-sri-lanka`, ~10 models | Allows all | Apple only, custom Laravel site. Variant names "iPhone 16 - iPhone 16 128GB Pink"; availability mostly `LimitedAvailability` (counted as in stock). Links to `/used-items` are skipped |

xmobile.lk was planned here but is not added: its JSON-LD variants carry
`price: null`, and the prices sit in the Next.js payload as per-payment-method
tiers. Its backend (`xmobile-api.freshpixl.com`) has a working Store API and
GraphQL, but that host's robots.txt is `Disallow: /`.

### HTML chains (2026-12-14)

| Shop | How | Notes |
|---|---|---|
| buyabans.com | `/product-list?category_id=<path>&page=N` (JSON with card HTML), smart phones and iPhone categories | robots.txt allows all. Phones are one product per colour with storage in the name. iPhones name no storage, so their product page is read: `<product-component :product>` JSON lists each variant's capacity, price and `in_stock_inventory` |
| singersl.com | `/products/electronics/mobile-phones/smart-phone?page=N`, server-rendered cards | robots.txt allows category pages. Full name is the image alt. Cards without an add-to-cart link say "Find in Store": stock left unknown |

mymobile.lk was checked and left out: eight phones, names without storage, and a brand filter that mislabels some (a Pixel under Huawei).

## Later (phase 2)

| Shop | Why later |
|---|---|
| xmobile.lk | WooCommerce, but robots.txt disallows `/wp-json/`: needs an HTML scraper |
| phonecity.lk | WooCommerce, `Crawl-delay: 10` |
| wasi.lk | WooCommerce, general electronics, `Crawl-delay: 30` |
| mysoftlogic.lk, fono.lk | Big chains, mostly company warranty; custom platforms, one HTML scraper each (mysoftlogic sits behind a Zenedge WAF) |

## Left out

| Shop | Reason |
|---|---|
| presentsolution.lk | "Bot Verification" page (403) on every request (2026-10-23; no longer seen 2026-12-14, added above) |
| buyphonez.lk | Cloudflare "Attention Required" block |
| simplytek.lk | Answers 429 `local_rate_limited` to the first request (2026-10-23; on 2026-12-14 `products.json` answered from home and a data-centre browser) |
| daraz.lk | Marketplace of third-party sellers; robots.txt disallows `/catalog/` |
| ikman.lk | Classifieds, mostly used phones |
| phoneprice.lk | A competing price site, not a shop (origin down, 522) |
