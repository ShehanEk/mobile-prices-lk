import { rupees, type HistoryPoint } from '@/lib/prices'
import type { Verdict } from '@/lib/verdict'

/**
 * Lowest in-stock price per day over 90 days: any warranty (solid) and company
 * warranty (dashed). Server-rendered, no JavaScript. The line stretches to the
 * tile; its labels are HTML over it, so they keep their size at every width.
 * Callers render it only with ≥ 2 points.
 */

const dayFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const dayLabel = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00Z`))

type Tag = { x: number; y: number; price: number; text: string; side: 'above' | 'below' }

function Marker({ tag, backed }: { tag: Tag; backed: boolean }) {
  // Labels near an edge run inwards from it, so they never leave the tile. With a second line to cross, they are backed.
  const align = tag.x < 16 ? 'left-0 text-left' : tag.x > 84 ? 'right-0 text-right' : 'left-1/2 -translate-x-1/2 text-center'
  return (
    <span className="absolute h-0 w-0" style={{ left: `${tag.x}%`, top: `${tag.y}%` }}>
      <span className="absolute -left-[7px] -top-[7px] h-3.5 w-3.5 rounded-full border-3 border-card bg-accent shadow-[0_0_0_1px_var(--color-accent)]" />
      <span className={`absolute whitespace-nowrap leading-[1.25] ${align} ${tag.side === 'above' ? 'bottom-3.5' : 'top-3.5'} ${backed ? 'rounded-lg bg-sky/85' : ''}`}>
        <span className="block text-[15px] font-bold tracking-[-0.02em]">{rupees(tag.price)}</span>
        <span className="block text-[13px] text-ink-2">{tag.text}</span>
      </span>
    </span>
  )
}

export function PriceChart({ points, verdict }: { points: HistoryPoint[]; verdict: Verdict | null }) {
  const first = points[0]
  const last = points[points.length - 1]
  const company = points.filter((p) => p.companyLkr !== null)
  const hasCompany = company.length > 1

  const values = points.flatMap((p) => (hasCompany && p.companyLkr !== null ? [p.anyLkr, p.companyLkr] : [p.anyLkr]))
  const min = Math.min(...values)
  const max = Math.max(...values)
  const start = Date.parse(first.day)
  const x = (day: string) => (100 * (Date.parse(day) - start)) / (Date.parse(last.day) - start)
  const y = (v: number) => (max === min ? 50 : 100 * (1 - (v - min) / (max - min)))
  const path = (list: { day: string; v: number }[]) => list.map((p) => `${x(p.day).toFixed(2)},${y(p.v).toFixed(2)}`).join(' ')
  const any = path(points.map((p) => ({ day: p.day, v: p.anyLkr })))

  const low = points.reduce((a, b) => (b.anyLkr < a.anyLkr ? b : a))
  const high = points.reduce((a, b) => (b.anyLkr > a.anyLkr ? b : a))
  const flat = low.anyLkr === high.anyLkr
  const isLow = last.anyLkr === low.anyLkr
  const isHigh = last.anyLkr === high.anyLkr
  // The latest price sits on the side the high or low label leaves free.
  const upper = last.anyLkr - low.anyLkr >= high.anyLkr - last.anyLkr
  const tags: Tag[] = [
    ...(isLow || flat ? [] : [{ x: x(low.day), y: y(low.anyLkr), price: low.anyLkr, text: `Lowest, ${dayLabel(low.day)}`, side: 'below' as const }]),
    ...(isHigh || flat ? [] : [{ x: x(high.day), y: y(high.anyLkr), price: high.anyLkr, text: `Highest, ${dayLabel(high.day)}`, side: 'above' as const }]),
    {
      x: 100,
      y: y(last.anyLkr),
      price: last.anyLkr,
      text: flat ? 'Latest' : isLow ? 'Latest, the lowest' : isHigh ? 'Latest, the highest' : 'Latest',
      side: flat || isHigh ? 'above' : isLow ? 'below' : upper ? 'below' : 'above',
    },
  ]

  const label =
    `Lowest in-stock price from ${dayLabel(first.day)} to ${dayLabel(last.day)}: ${rupees(first.anyLkr)} to ${rupees(last.anyLkr)}` +
    (hasCompany ? `; with company warranty ${rupees(company[0].companyLkr!)} to ${rupees(company[company.length - 1].companyLkr!)}.` : '.') +
    (flat ? '' : ` Lowest ${rupees(low.anyLkr)} on ${dayLabel(low.day)}, highest ${rupees(high.anyLkr)} on ${dayLabel(high.day)}.`)

  return (
    <figure className="m-0 min-w-0 rounded-[28px] bg-sky p-6 sm:rounded-[36px] sm:p-9">
      <figcaption>
        <h2 className="m-0 text-[26px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[28px]">{verdict?.title ?? 'What the price has done'}</h2>
        <p className="m-0 mt-2 text-[16px] text-ink-2">
          The lowest price in stock each day{hasCompany ? '' : ', any warranty'}.
        </p>
        {hasCompany && (
          <p className="m-0 mt-2 flex flex-wrap gap-x-5 text-[14px] text-ink-2">
            <span className="inline-flex items-center gap-2">
              <svg aria-hidden width="22" height="4" className="stroke-accent" strokeWidth="3"><path d="M0 2h22" /></svg>
              Any warranty
            </span>
            <span className="inline-flex items-center gap-2">
              <svg aria-hidden width="22" height="4" className="stroke-ink-3" strokeWidth="2.5" strokeDasharray="5 3"><path d="M0 2h22" /></svg>
              Company warranty
            </span>
          </p>
        )}
      </figcaption>

      <div role="img" aria-label={label} className="relative mt-4 h-[250px] sm:h-[330px]">
        <div className="absolute inset-x-1.5 bottom-[58px] top-[58px]">
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <polygon points={`0,122 ${any} 100,122`} className="fill-card" fillOpacity=".55" />
            {hasCompany && (
              <polyline
                points={path(company.map((p) => ({ day: p.day, v: p.companyLkr! })))}
                fill="none"
                className="stroke-ink-3"
                strokeWidth="2.5"
                strokeDasharray="5 5"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            )}
            <polyline points={any} fill="none" className="stroke-accent" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {tags.map((t) => (
            <Marker key={t.text} tag={t} backed={hasCompany} />
          ))}
        </div>
      </div>
      <div aria-hidden className="mt-2 flex justify-between text-[13px] text-ink-2">
        <span>{dayLabel(first.day)}</span>
        <span>{dayLabel(last.day)}</span>
      </div>
    </figure>
  )
}
