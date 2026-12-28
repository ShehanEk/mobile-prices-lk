import { ViewTransition, type CSSProperties } from 'react'
import Link from 'next/link'

import { FRONT, BackShape, FrontShape } from './PhoneArt'
import { OutIcon } from './icons'
import { LAYOUTS, room, shades, type Finish, type PhoneLook } from '@/lib/phone-art'
import { WARRANTY_TITLE, configLabel, rupees, type PhoneSummary } from '@/lib/prices'
import { phoneName } from '@/lib/site'
import type { Verdict } from '@/lib/verdict'

/**
 * The first screen of a phone page: name, memory and storage, the cheapest
 * price in stock with its shop and warranty, whether today is a good day to
 * buy, and the phone itself on a plinth. Laid out in showroom.css.
 */

const rule = (selector: string, vars: Record<string, string>) =>
  `${selector}{${Object.entries(vars)
    .map(([k, v]) => `${k}:${v}`)
    .join(';')}}`

/**
 * Sets the finish for everything inside `.finish`, and swaps it when a swatch
 * is picked. CSS only, so it works before (and without) JavaScript. The values
 * come from the colour table in phone-art.ts, never from page data.
 */
export function FinishStyles({ finishes }: { finishes: Finish[] }) {
  const picked = finishes.map((f, i) => ({ on: i === 0 ? '.finish' : `.finish:has(#finish-${i}:checked)`, base: f.base }))
  const css = [
    ...picked.map(({ on, base }) => rule(on, { ...shades(base), ...room(base).light })),
    `@media (prefers-color-scheme:dark){${picked.map(({ on, base }) => rule(on, room(base).dark)).join('')}}`,
    ...finishes.map((_, i) => `.finish:has(#finish-${i}:checked) .finish-name-${i}{display:block}`),
  ].join('\n')
  return <style>{css}</style>
}

function Plinth({ id, cx, top, rx, ry, h }: { id: string; cx: number; top: number; rx: number; ry: number; h: number }) {
  const s = (offset: number, v: string) => <stop offset={offset} style={{ stopColor: `var(${v})` }} />
  return (
    <>
      <linearGradient id={id}>{s(0, '--floor-2')}{s(0.24, '--floor')}{s(0.42, '--wall')}{s(0.66, '--floor')}{s(1, '--floor-2')}</linearGradient>
      <path d={`M${cx - rx} ${top}V${top + h}H${cx + rx}V${top}Z`} fill={`url(#${id})`} />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} style={{ fill: 'var(--wall-2)' }} />
      <ellipse cx={cx} cy={top} rx={rx - 1} ry={ry - 1} fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="1.5" />
    </>
  )
}

const Shadow = ({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="url(#plinth-shadow)" />
)

function Scene({ look, name }: { look: PhoneLook; name: string }) {
  const { w, h } = LAYOUTS[look.back]
  const fold = look.back === 'fold'
  // Everything stands 590 down on the front plinth; a fold is wide, so it is drawn shorter.
  const scale = (fold ? 440 : 551) / h
  return (
    <svg viewBox="0 0 640 700" role="img" aria-label={`Drawing of the ${name}`} className="block h-auto w-full">
      <defs>
        <radialGradient id="plinth-shadow">
          <stop stopColor="#12131f" stopOpacity=".6" />
          <stop offset=".5" stopColor="#12131f" stopOpacity=".28" />
          <stop offset="1" stopColor="#12131f" stopOpacity="0" />
        </radialGradient>
      </defs>
      {!fold && (
        <>
          <Plinth id="plinth-back" cx={486} top={494} rx={148} ry={20} h={220} />
          <Shadow cx={500} cy={497} rx={112} ry={12} />
          <g transform={`translate(386 71) scale(${202 / FRONT.w})`}>
            <FrontShape front={look.front} />
          </g>
        </>
      )}
      <Plinth id="plinth-front" cx={240} top={590} rx={226} ry={30} h={120} />
      <Shadow cx={260} cy={595} rx={(w * scale) / 2 + 40} ry={18} />
      <g transform={`translate(${240 - (w * scale) / 2} ${590 - h * scale}) scale(${scale})`}>
        <BackShape back={look.back} label={look.label} />
      </g>
    </svg>
  )
}

function Swatches({ finishes }: { finishes: Finish[] }) {
  return (
    <fieldset className="hero-finishes m-0 min-w-0 border-0 p-0">
      <legend className="sr-only">See it in another colour</legend>
      <span className="hero-finish-name text-[14px] font-bold">
        {finishes.map((f, i) => (
          <span key={i} className={`finish-name-${i} hidden`}>
            {f.name}
          </span>
        ))}
      </span>
      <span className="flex justify-center">
        {finishes.map((f, i) => (
          <label key={i} className="swatch">
            <input type="radio" name="finish" id={`finish-${i}`} defaultChecked={i === 0} />
            <span style={{ background: f.base }} />
            <span className="sr-only">{f.name}</span>
          </label>
        ))}
      </span>
    </fieldset>
  )
}

function Gauge({ verdict }: { verdict: Verdict }) {
  const plain = (n: number) => rupees(n).replace('Rs ', '')
  return (
    <a href="#history" className="hero-verdict">
      <span className="text-[16px] leading-[1.4]">
        <strong className="font-bold">{verdict.headline}</strong>
        <span className="block text-ink-2">{verdict.detail}</span>
      </span>
      {verdict.kind !== 'flat' && (
        <span className="block min-w-0 flex-1">
          <span aria-hidden className="relative block h-2 rounded-full bg-linear-to-r from-[#a5a2cc] to-[#38345f] dark:from-[#4a4678] dark:to-[#c0bbee]">
            <span className="absolute -top-1.5 h-5 w-5 rounded-full border-5 border-ink bg-card" style={{ left: `calc(${verdict.position}% - ${verdict.position / 5}px)` }} />
          </span>
          <span className="mt-[9px] flex justify-between gap-3 whitespace-nowrap text-[13px] leading-[1.3] text-ink-2">
            <span>Low {plain(verdict.lowLkr)}</span>
            <span>High {plain(verdict.highLkr)}</span>
          </span>
        </span>
      )}
    </a>
  )
}

export function PhoneHero({
  phone,
  configs,
  look,
  finishes,
  verdict,
}: {
  phone: PhoneSummary
  configs: PhoneSummary[]
  look: PhoneLook
  finishes: Finish[]
  verdict: Verdict | null
}) {
  const name = phoneName(phone)
  const best = phone.overall
  const swatches = finishes.length > 1
  // Phones: three or four a row, so even seven configurations take two rows.
  const across = configs.length <= 3 ? configs.length : configs.length <= 6 && configs.length !== 4 ? 3 : 4
  const rows = Math.ceil(configs.length / across)

  return (
    <section aria-label="Cheapest price" className={`hero hero-${look.back}`} style={{ '--across': across, '--rows': rows } as CSSProperties}>
      <div className="hero-room">
        <div className="hero-scene">
          <Scene look={look} name={name} />
        </div>
      </div>

      <div className="hero-title">
        <ViewTransition name={`phone-${phone.phoneId}`} share="morph" default="none">
          <h1 className="m-0 font-bold">{name}</h1>
        </ViewTransition>
      </div>

      <nav aria-label="Memory and storage" className={`hero-options ${configs.length === 1 ? 'single' : ''}`}>
        {configs.map((c) => {
          const parts = configLabel(c).split(' · ')
          return (
            <Link key={c.phoneId} href={`/${phone.brandSlug}/${c.phoneId}`} aria-current={c.phoneId === phone.phoneId ? 'page' : undefined}>
              {parts.map((part, i) => (
                <span key={part} className="contents">
                  {i > 0 && <span className="dot"> · </span>}
                  <span>{part}</span>
                </span>
              ))}
            </Link>
          )
        })}
      </nav>

      <div className="hero-answer">
        <p className={`m-0 text-[16px] font-semibold ${best?.inStock ? 'text-live-ink' : 'text-ink-2'}`}>
          {best?.inStock && <span aria-hidden className="mr-2 inline-block h-2 w-2 rounded-full bg-live align-[1px]" />}
          {!best ? 'No price confirmed this week' : best.inStock ? 'Cheapest in stock' : 'Out of stock. Last price'}
        </p>
        {best ? (
          <>
            <p className={`hero-price font-bold ${best.priceLkr >= 1_000_000 ? 'long' : ''}`}>{rupees(best.priceLkr)}</p>
            <p className="m-0 text-[19px] font-bold leading-[1.3] tracking-[-0.015em]">{best.shop}</p>
            <p className="hero-warranty mt-[3px] text-[16px] leading-[1.4] text-ink-2">
              <strong className="font-bold text-ink">{WARRANTY_TITLE[best.warranty]}.</strong> {best.warrantyText ?? 'No warranty on the listing'}
            </p>
          </>
        ) : (
          <p className="hero-warranty mt-2 text-[16px] leading-[1.4] text-ink-2">The last prices we saw are listed below.</p>
        )}
      </div>

      {best && (
        <div className="hero-cta">
          <a href={best.url} target="_blank" rel="noopener nofollow" className="btn inline-flex min-h-14 items-center justify-center gap-2 rounded-full px-7 text-[17px] font-bold">
            Visit {best.shop} <OutIcon size={20} />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      )}

      {verdict && (
        <div className="hero-good">
          <Gauge verdict={verdict} />
        </div>
      )}

      {swatches && <Swatches finishes={finishes} />}
    </section>
  )
}
