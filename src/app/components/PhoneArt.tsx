import { useId, type CSSProperties } from 'react'

import { LAYOUTS, shades, type Back, type Front, type Layout, type Thumb } from '@/lib/phone-art'

/**
 * The drawn phones. One set of parts, placed by the layouts in
 * src/lib/phone-art.ts. Every colour is a CSS variable (`shades`), so a drawing
 * takes whatever finish its container sets, and the phone page's swatches
 * recolour it without JavaScript.
 *
 * `PhoneBack` and `PhoneFront` are the full drawings, for a few per page.
 * `PhoneThumb` is a flat one for lists: `ThumbSprite` puts each layout on the
 * page once and every row only points at it.
 */

const stop = (offset: number, color: string, opacity?: number) => (
  <stop offset={offset} style={{ stopColor: color, stopOpacity: opacity }} />
)
const HI = 'var(--f-hi)'
const MID = 'var(--f-mid)'
const LO = 'var(--f-lo)'
const FH = 'var(--f-fh)'
const FM = 'var(--f-fm)'
const FL = 'var(--f-fl)'

/** Gradients: b body, f frame, s sheen, e edge light, r metal ring, g glass, h highlight, d lens shadow. */
function Defs({ u }: { u: string }) {
  return (
    <defs>
      <linearGradient id={`${u}b`} x1="0" y1="0" x2="1" y2="1">{stop(0, HI)}{stop(0.42, MID)}{stop(1, LO)}</linearGradient>
      <linearGradient id={`${u}f`} x1="0" y1="0" x2="1" y2="0">{stop(0, FL)}{stop(0.012, FH)}{stop(0.04, FM)}{stop(0.95, FM)}{stop(0.985, FH, 0.9)}{stop(1, FL)}</linearGradient>
      <linearGradient id={`${u}s`} x1="0" y1=".1" x2="1" y2=".62">{stop(0.12, '#fff', 0)}{stop(0.34, '#fff', 0.2)}{stop(0.46, '#fff', 0.05)}{stop(0.5, '#fff', 0.13)}{stop(0.66, '#fff', 0)}</linearGradient>
      <linearGradient id={`${u}e`} x1="0" y1="0" x2="1" y2="1">{stop(0, '#fff', 0.85)}{stop(0.35, '#fff', 0.15)}{stop(0.7, '#000', 0.12)}{stop(1, '#000', 0.3)}</linearGradient>
      <linearGradient id={`${u}r`} x1="0" y1="0" x2="1" y2="1">{stop(0, FH)}{stop(0.5, FM)}{stop(1, FL)}</linearGradient>
      <radialGradient id={`${u}g`} cx=".4" cy=".36" r=".7">{stop(0, '#3d4a72')}{stop(0.45, '#1a2138')}{stop(1, '#07080d')}</radialGradient>
      <radialGradient id={`${u}h`}>{stop(0, '#fff', 0.95)}{stop(0.4, '#fff', 0.4)}{stop(1, '#fff', 0)}</radialGradient>
      <radialGradient id={`${u}d`}>{stop(0, '#0d0e1a', 0.55)}{stop(0.72, '#0d0e1a', 0.35)}{stop(1, '#0d0e1a', 0)}</radialGradient>
    </defs>
  )
}

function Lens({ u, x, y, r, ring }: { u: string; x: number; y: number; r: number; ring: boolean }) {
  const k = (n: number) => Math.round(r * n * 10) / 10
  return (
    <g transform={`translate(${x} ${y})`}>
      {ring && <circle cx={k(0.1)} cy={k(0.16)} r={k(1.22)} fill={`url(#${u}d)`} />}
      {ring && <circle r={r} fill={`url(#${u}r)`} />}
      <circle r={k(ring ? 0.9 : 1)} fill="#090a0f" />
      <circle r={k(0.76)} fill="none" stroke="#343848" strokeWidth={k(0.03)} />
      <circle r={k(0.62)} fill={`url(#${u}g)`} />
      <circle r={k(0.4)} fill="none" stroke="#56618a" strokeOpacity=".5" strokeWidth={k(0.03)} />
      <circle r={k(0.24)} fill="#04050a" />
      <path d={`M${k(0.5)} ${k(0.1)}A${k(0.51)} ${k(0.51)} 0 0 1 ${k(0.1)} ${k(0.5)}`} fill="none" stroke="#8a86c9" strokeOpacity=".5" strokeWidth={k(0.07)} strokeLinecap="round" />
      <ellipse cx={-k(0.27)} cy={-k(0.3)} rx={k(0.23)} ry={k(0.16)} transform={`rotate(-42 ${-k(0.27)} ${-k(0.3)})`} fill={`url(#${u}h)`} />
    </g>
  )
}

function Body({ u, w, h, r }: { u: string; w: number; h: number; r: number }) {
  return (
    <>
      <rect x={w - 3} y={h * 0.235} width="8" height={h * 0.1} rx="4" fill={`url(#${u}r)`} />
      <rect x={w - 3} y={h * 0.36} width="8" height={h * 0.055} rx="4" fill={`url(#${u}r)`} />
      <rect width={w} height={h} rx={r} fill={`url(#${u}f)`} />
      <rect x="11" y="11" width={w - 22} height={h - 22} rx={r - 10} fill={`url(#${u}b)`} />
      <rect x="11" y="11" width={w - 22} height={h - 22} rx={r - 10} fill={`url(#${u}s)`} />
      <rect x="12.5" y="12.5" width={w - 25} height={h - 25} rx={r - 11} fill="none" stroke={`url(#${u}e)`} strokeWidth="3.5" />
    </>
  )
}

/** The open half of a folding phone, beside its back. */
function InnerScreen({ u, h }: { u: string; h: number }) {
  return (
    <>
      <clipPath id={`${u}c`}><rect x="752" y="36" width="644" height={h - 72} rx="38" /></clipPath>
      <rect x="738" y="22" width="672" height={h - 44} rx="48" fill="#08090d" />
      <g clipPath={`url(#${u}c)`}>
        <rect x="740" width="692" height={h} fill={`url(#${u}b)`} />
        <circle cx="1300" cy="1150" r="470" fill={HI} fillOpacity=".5" />
        <circle cx="850" cy="1480" r="420" fill={LO} fillOpacity=".55" />
        <rect x="740" width="692" height={h} fill={`url(#${u}s)`} />
      </g>
      <rect x="704" width="28" height={h} fill={`url(#${u}r)`} />
      <rect x="708" width="5" height={h} fill="#fff" fillOpacity=".4" />
      <rect x="728" width="4" height={h} fillOpacity=".35" />
    </>
  )
}

function Island({ u, box: [x, y, w, h, r] }: { u: string; box: [number, number, number, number, number] }) {
  return (
    <>
      {[0, 2, 4].map((i) => (
        <rect key={i} x={x - 4 + i * 3} y={y + 2 + i * 5} width={w + 8} height={h + 8} rx={r + 4} fill="#0d0e1a" fillOpacity=".1" />
      ))}
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${u}r)`} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx={r - 5} fill={`url(#${u}b)`} stroke={`url(#${u}e)`} strokeWidth="3" />
    </>
  )
}

/** The drawing without its `<svg>`, so a scene can place it. */
export function BackShape({ back, label }: { back: Back; label: string }) {
  const u = useId()
  const l: Layout = LAYOUTS[back]
  // The number fills the slab's width, or its height limit for one or two characters.
  const size = Math.min(420, Math.round(1010 / label.length))
  return (
    <>
      <Defs u={u} />
      <Body u={u} w={l.w} h={l.h} r={l.r} />
      {back === 'fold' && <InnerScreen u={u} h={l.h} />}
      {l.panel && (
        <rect x={l.panel[0]} y={l.panel[1]} width={l.panel[2]} height={l.panel[3]} rx={l.panel[4]} fill={HI} fillOpacity=".22" stroke={`url(#${u}e)`} strokeWidth="3" />
      )}
      {l.island && <Island u={u} box={l.island} />}
      {l.glass && <rect x={l.glass[0]} y={l.glass[1]} width={l.glass[2]} height={l.glass[3]} rx={l.glass[4]} fill="#090a0f" />}
      {l.lenses.map(([x, y, r, ring = true]) => (
        <Lens key={`${x}-${y}`} u={u} x={x} y={y} r={r} ring={ring} />
      ))}
      {l.dots?.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#0b0c12" />)}
      {l.flash && (
        <g transform={`translate(${l.flash[0]} ${l.flash[1]})`}>
          <circle r={l.flash[2]} fill={`url(#${u}r)`} />
          <circle r={l.flash[2] * 0.78} fill="#fbf4e2" />
        </g>
      )}
      {back === 'plain' && (
        <text x={l.w / 2} y={120 + size * 0.74} textAnchor="middle" fontSize={size} fontWeight="700" letterSpacing={-size * 0.05} style={{ fill: 'var(--f-ink)' }}>
          {label}
        </text>
      )}
    </>
  )
}

export const FRONT = { w: 781, h: 1636 }

export function FrontShape({ front }: { front: Front }) {
  const u = useId()
  const { w, h } = FRONT
  return (
    <>
      <Defs u={u} />
      <rect x="-5" y={h * 0.3} width="8" height={h * 0.1} rx="4" fill={`url(#${u}r)`} />
      <rect width={w} height={h} rx="96" fill={`url(#${u}f)`} />
      <rect x="10" y="10" width={w - 20} height={h - 20} rx="87" fill="#07080c" />
      <clipPath id={`${u}c`}><rect x="24" y="24" width={w - 48} height={h - 48} rx="74" /></clipPath>
      <g clipPath={`url(#${u}c)`}>
        <rect width={w} height={h} fill={`url(#${u}b)`} />
        <circle cx="610" cy="1180" r="560" fill={HI} fillOpacity=".55" />
        <circle cx="120" cy="1420" r="470" fill={LO} fillOpacity=".6" />
        <circle cx="700" cy="1560" r="330" fill={MID} />
        <circle cx="470" cy="1700" r="300" fill={HI} fillOpacity=".8" />
        <rect width={w} height={h} fill={`url(#${u}s)`} />
      </g>
      {front === 'hole' && <circle cx={w / 2} cy="72" r="19" fill="#05060a" />}
      {front === 'pill' && <rect x={w / 2 - 112} y="52" width="224" height="64" rx="32" fill="#05060a" />}
      {front === 'notch' && <path d={`M${w / 2 - 190} 22H${w / 2 + 190}V44Q${w / 2 + 190} 84 ${w / 2 + 150} 84H${w / 2 - 150}Q${w / 2 - 190} 84 ${w / 2 - 190} 44Z`} fill="#07080c" />}
    </>
  )
}

type ArtProps = { base?: string; className?: string; title?: string }

/** `base` sets the finish; without it the drawing takes its container's. */
function Frame({ w, h, base, className, title, children }: ArtProps & { w: number; h: number; children: React.ReactNode }) {
  return (
    <svg
      viewBox={`-12 -6 ${w + 24} ${h + 6}`}
      className={`block h-auto w-full overflow-visible ${className ?? ''}`}
      style={base ? (shades(base) as CSSProperties) : undefined}
      {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
    >
      {children}
    </svg>
  )
}

export function PhoneBack({ back, label, ...rest }: ArtProps & { back: Back; label: string }) {
  return (
    <Frame w={LAYOUTS[back].w} h={LAYOUTS[back].h} {...rest}>
      <BackShape back={back} label={label} />
    </Frame>
  )
}

export function PhoneFront({ front, ...rest }: ArtProps & { front: Front }) {
  return (
    <Frame w={FRONT.w} h={FRONT.h} {...rest}>
      <FrontShape front={front} />
    </Frame>
  )
}

/* Flat drawings for lists */

const box = (l: Layout) => `0 0 ${l.w} ${l.h}`

/** Each layout a list uses, once. Put it on the page before the rows that point at it. */
export function ThumbSprite({ backs }: { backs: Iterable<Back> }) {
  return (
    <svg aria-hidden width="0" height="0" className="absolute">
      {[...new Set(backs)].map((back) => {
        const l: Layout = LAYOUTS[back]
        return (
          <symbol key={back} id={`thumb-${back}`} viewBox={box(l)}>
            <rect width={l.w} height={l.h} rx={l.r} style={{ fill: FM }} />
            <rect x="18" y="18" width={l.w - 36} height={l.h - 36} rx={l.r - 14} style={{ fill: MID }} />
            {back === 'fold' && <rect x="742" y="36" width="650" height={l.h - 72} rx="40" style={{ fill: HI }} />}
            {l.island && <rect x={l.island[0]} y={l.island[1]} width={l.island[2]} height={l.island[3]} rx={l.island[4]} style={{ fill: HI }} />}
            {l.glass && <rect x={l.glass[0]} y={l.glass[1]} width={l.glass[2]} height={l.glass[3]} rx={l.glass[4]} fill="#090a0f" />}
            {l.lenses.map(([x, y, r]) => (
              <g key={`${x}-${y}`}>
                <circle cx={x} cy={y} r={r} fill="#11131c" />
                <circle cx={x} cy={y} r={r * 0.45} fill="#3d4a72" />
              </g>
            ))}
          </symbol>
        )
      })}
    </svg>
  )
}

export function PhoneThumb({ art, className = '' }: { art: Thumb; className?: string }) {
  const l: Layout = LAYOUTS[art.back]
  const size = Math.min(400, Math.round(1010 / art.label.length))
  return (
    <svg aria-hidden viewBox={box(l)} className={`block flex-none ${className}`} style={shades(art.base) as CSSProperties}>
      <use href={`#thumb-${art.back}`} width={l.w} height={l.h} />
      {art.back === 'plain' && (
        <text x={l.w / 2} y={120 + size * 0.74} textAnchor="middle" fontSize={size} fontWeight="700" letterSpacing={-size * 0.05} style={{ fill: 'var(--f-ink)' }}>
          {art.label}
        </text>
      )}
    </svg>
  )
}
