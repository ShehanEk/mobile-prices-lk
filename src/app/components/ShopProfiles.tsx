import { SHOP_PROFILES, type ShopNote } from '@/lib/shops'
import type { ShopStats } from '@/lib/shop-stats'
import { TRACKED_SHOPS } from '@/lib/site'
import { OutIcon } from './icons'

const TONE: Record<ShopNote['tone'], string> = { good: 'bg-live', check: 'bg-check' }

/** One column set for the heading row and every shop, from 960px. */
const COLUMNS = 'min-[960px]:grid min-[960px]:grid-cols-[minmax(0,1.5fr)_.6fr_.6fr_.6fr_minmax(0,2fr)] min-[960px]:gap-x-6'

/** The value, then its label: beside the column heading on a desktop the label is for screen readers only. */
function Stat({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col">
      <span className="text-[20px] font-bold leading-[1.3] tracking-[-0.02em] min-[960px]:text-[24px]">{value}</span>
      <span className="text-[13px] text-ink-3 min-[960px]:sr-only">{label}</span>
    </span>
  )
}

const percent = (value: number | null) => (value === null ? '–' : `${value}%`)

/** What each shop is like to buy from: our own numbers, its branches, and what reviews mention. */
export function ShopProfiles({ stats }: { stats: Record<string, ShopStats> }) {
  return (
    <section id="shops" aria-labelledby="shops-title" className="pt-[72px] sm:pt-[104px]">
      <h2 id="shops-title" className="m-0 text-[31px] font-bold leading-[1.1] tracking-[-0.025em] sm:text-[40px]">
        Know the shop before you buy
      </h2>
      <p className="m-0 mb-6 mt-2.5 max-w-[680px] text-[16px] leading-normal text-ink-3 sm:mb-8 sm:text-[17px]">
        Cheapest is the share of a shop’s phones it sells for least, among phones another shop also has in stock. We summarise Google reviews every 3 months.
      </p>

      <div aria-hidden className={`hidden pb-3 text-[14px] font-semibold text-ink-3 ${COLUMNS}`}>
        <span>Shop</span>
        <span>Phones listed</span>
        <span>In stock</span>
        <span>Cheapest</span>
        <span>Recent Google reviews mention</span>
      </div>

      <ul className="m-0 list-none border-b border-line p-0">
        {TRACKED_SHOPS.map((shop) => {
          const profile = SHOP_PROFILES[shop]
          const { phones, inStockPct, cheapestPct } = stats[shop]
          return (
            <li key={shop} className={`flex flex-col gap-3 border-t border-line py-4 min-[960px]:py-6 ${COLUMNS}`}>
              <div className="min-w-0">
                <h3 className="m-0 text-[20px] font-bold leading-[1.3] tracking-[-0.02em]">
                  <a href={profile.website} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 hover:text-link min-[960px]:min-h-0">
                    {shop} <OutIcon />
                  </a>
                </h3>
                <ul className="m-0 flex list-none flex-wrap gap-x-4 p-0 text-[15px] text-ink-3 min-[960px]:mt-1 min-[960px]:flex-col">
                  {profile.branches.map((b) => (
                    <li key={b.name}>
                      <a href={b.mapsUrl} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center underline decoration-line-strong/50 underline-offset-4 hover:text-link">
                        {b.name}
                        <span className="sr-only">, open in Maps</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-3 min-[960px]:contents">
                <Stat value={phones.toLocaleString('en-LK')} label="phones listed" />
                <Stat value={percent(inStockPct)} label="in stock" />
                <Stat value={percent(cheapestPct)} label="cheapest" />
              </div>

              <div className="min-w-0 text-[15px] leading-[1.45]">
                {profile.reviews ? (
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {profile.reviews.notes.map((n) => (
                      <li key={n.attribute} className="flex gap-2.5">
                        <span aria-hidden className={`mt-[7px] h-2 w-2 flex-none rounded-full ${TONE[n.tone]}`} />
                        <span>
                          <strong className="font-bold">{n.attribute}.</strong> {n.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="block text-ink-3">Not enough recent reviews to summarise.</span>
                )}
                <a href={profile.reviewsUrl} target="_blank" rel="noopener" className="inline-flex min-h-8 items-center text-[14px] text-ink-3 underline decoration-line-strong/50 underline-offset-4 hover:text-link">
                  {profile.reviews ? `${profile.reviews.count} Google reviews, ${profile.reviews.period}` : 'Read them on Google'}
                </a>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
