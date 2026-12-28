/**
 * What the site's phone drawings look like: which back a model gets and which
 * colours it comes in. Pure, so pages, client lists and tests all read it.
 *
 * Drawings are our own, never product photos and never with a logo. A model
 * gets a camera layout only when `BACKS` names it. Everything else is a plain
 * slab with the model's number on it: a wrong camera would show a different
 * phone. To draw another model, add its rule here (and a layout if it is new).
 */

/** A lens: x, y, radius, and whether it stands in its own metal ring. */
type Lens = [x: number, y: number, r: number, ring?: boolean]
type Box = [x: number, y: number, w: number, h: number, r: number]

export type Layout = {
  w: number
  h: number
  /** Corner radius of the body. */
  r: number
  /** The raised camera area, if the lenses share one. */
  island?: Box
  /** A black glass bar inside the island. */
  glass?: Box
  lenses: Lens[]
  flash?: [x: number, y: number, r: number]
  /** Small sensors: x, y, radius. */
  dots?: [number, number, number][]
  /** A panel set into the lower back. */
  panel?: Box
}

const TRIO: Lens[] = [[132, 142, 74], [132, 322, 74], [132, 502, 74]]

export const LAYOUTS = {
  s26u: { w: 781, h: 1636, r: 96, island: [56, 58, 208, 628, 104], lenses: [[160, 164, 84], [160, 372, 84], [160, 580, 84], [346, 262, 50]], flash: [346, 146, 25], dots: [[346, 372, 17]] },
  ultra: { w: 790, h: 1623, r: 34, lenses: [[150, 164, 84], [150, 372, 84], [150, 580, 84], [340, 262, 50]], flash: [340, 146, 25], dots: [[340, 372, 17]] },
  s26: { w: 717, h: 1496, r: 98, island: [52, 54, 192, 530, 96], lenses: [[148, 150, 74], [148, 319, 74], [148, 488, 74]], flash: [312, 150, 22] },
  trio: { w: 730, h: 1510, r: 92, lenses: TRIO, flash: [276, 142, 22] },
  fold: { w: 1432, h: 1584, r: 60, island: [56, 60, 196, 540, 98], lenses: [[154, 158, 72], [154, 330, 72], [154, 502, 72]], flash: [318, 150, 22] },
  i17pm: { w: 780, h: 1634, r: 112, island: [20, 20, 740, 445, 100], lenses: [[146, 146, 88], [146, 342, 88], [340, 244, 88]], flash: [660, 140, 31], dots: [[660, 244, 7], [660, 346, 31]], panel: [64, 507, 652, 1063, 70] },
  i17p: { w: 719, h: 1500, r: 108, island: [20, 20, 679, 410, 92], lenses: [[135, 135, 81], [135, 315, 81], [313, 225, 81]], flash: [608, 129, 29], dots: [[608, 225, 6], [608, 319, 29]], panel: [64, 472, 591, 964, 70] },
  i17: { w: 715, h: 1496, r: 106, island: [50, 52, 206, 404, 103], lenses: [[153, 155, 82], [153, 353, 82]], flash: [330, 196, 26], dots: [[330, 262, 6]] },
  iphoneTriple: { w: 730, h: 1500, r: 100, island: [36, 36, 380, 380, 96], lenses: [[142, 142, 80], [142, 310, 80], [308, 226, 80]], flash: [344, 104, 24], dots: [[344, 348, 24]] },
  iphoneDiagonal: { w: 715, h: 1467, r: 100, island: [36, 36, 356, 356, 92], lenses: [[138, 138, 78], [290, 290, 78]], flash: [298, 130, 24] },
  iphoneStacked: { w: 715, h: 1467, r: 96, island: [36, 36, 356, 356, 92], lenses: [[138, 134, 76], [138, 294, 76]], flash: [298, 214, 26] },
  iphoneSingle: { w: 715, h: 1467, r: 100, lenses: [[132, 136, 78]], flash: [268, 136, 24] },
  p10p: { w: 720, h: 1528, r: 92, island: [42, 150, 636, 236, 118], glass: [64, 172, 470, 192, 96], lenses: [[158, 268, 72, false], [303, 268, 72, false], [430, 268, 72, false]], flash: [604, 268, 27], dots: [[604, 206, 9]] },
  p10: { w: 720, h: 1528, r: 92, island: [42, 150, 636, 236, 118], glass: [64, 172, 458, 192, 96], lenses: [[158, 268, 72, false], [290, 268, 72, false], [404, 268, 72, false]], flash: [604, 268, 27] },
  plain: { w: 745, h: 1560, r: 96, lenses: [] },
} satisfies Record<string, Layout>

export type Back = keyof typeof LAYOUTS
/** How the front camera sits in the screen. `bare`: we don't know, so none is drawn. */
export type Front = 'hole' | 'pill' | 'notch' | 'bare'

const NET = '(?: [45]G)?$'

/** Rules by brand, first match wins, tested against the model as we store it. */
const BACKS: Record<string, [RegExp, Back, Front][]> = {
  Apple: [
    [/^iPhone 17 Pro Max$/, 'i17pm', 'pill'],
    [/^iPhone 17 Pro$/, 'i17p', 'pill'],
    [/^iPhone (?:17|16(?: Plus)?)$/, 'i17', 'pill'],
    [/^iPhone 1[4-6] Pro(?: Max)?$/, 'iphoneTriple', 'pill'],
    [/^iPhone 1[1-3] Pro(?: Max)?$/, 'iphoneTriple', 'notch'],
    [/^iPhone 15(?: Plus)?$/, 'iphoneDiagonal', 'pill'],
    [/^iPhone 1[34](?: Plus| mini)?$/i, 'iphoneDiagonal', 'notch'],
    [/^iPhone 1[12](?: mini)?$/i, 'iphoneStacked', 'notch'],
    [/^iPhone 16e$/, 'iphoneSingle', 'notch'],
  ],
  Samsung: [
    [/^Galaxy S26 Ultra$/, 's26u', 'hole'],
    [/^Galaxy S26(?: Plus)?$/, 's26', 'hole'],
    [/^Galaxy S2[345] Ultra$/, 'ultra', 'hole'],
    [/^Galaxy S2[345](?: Plus| FE)?$/, 'trio', 'hole'],
    [/^Galaxy Z Fold ?[4-7]$/, 'fold', 'bare'],
    [new RegExp(`^Galaxy A(?:35|54|55)${NET}`), 'trio', 'hole'],
    [new RegExp(`^Galaxy A(?:14|15|16|24|25|34)${NET}`), 'trio', 'bare'],
    [new RegExp(`^Galaxy A(?:36|56)${NET}`), 's26', 'hole'],
    [new RegExp(`^Galaxy A(?:17|26)${NET}`), 's26', 'bare'],
  ],
  Google: [
    [/^Pixel (?:9|10) Pro(?: XL)?$/, 'p10p', 'hole'],
    [/^Pixel 10$/, 'p10', 'hole'],
  ],
}

/** The number a plain slab carries: "Honor 600" is 600, "Galaxy A07 5G" is A07, "iPhone Air" is Air. */
export function slabLabel(model: string): string {
  const words = model.replace(/[()]/g, '').split(/\s+/)
  const numbered = words.find((w) => /\d/.test(w) && !/^[45]G$/i.test(w))
  return (numbered ?? words[words.length - 1]).slice(0, 6)
}

export type PhoneLook = { back: Back; front: Front; label: string }

export function phoneLook(brand: string, model: string): PhoneLook {
  const rule = BACKS[brand]?.find(([re]) => re.test(model))
  return { back: rule?.[1] ?? 'plain', front: rule?.[2] ?? 'bare', label: slabLabel(model) }
}

/* Colours */

export type Finish = {
  /** The maker's name for it, or null when we have no colour list for the model. */
  name: string | null
  /** The back's main colour, #rrggbb. */
  base: string
}

/** Whole names first, where the last word alone would mislead. */
const PHRASES: Record<string, string> = {
  'cobalt violet': '#5b5788', 'sky blue': '#aecbdf', 'icy blue': '#c3d6e2', 'ice blue': '#c3d6e2', 'mist blue': '#b4c6d8',
  'light blue': '#b7cfe0', 'baby blue': '#b7cfe0', 'pale blue': '#b7cfe0', 'deep blue': '#3a4460', 'dark blue': '#33405f',
  'navy blue': '#33405f', 'midnight blue': '#2e3750', 'pacific blue': '#3d5563', 'sierra blue': '#a3b8cc', 'blue black': '#30364a',
  'pink gold': '#e3c0b5', 'rose gold': '#e3c0b5', 'light green': '#bfd3bb', 'mint green': '#bcdccb', 'dark green': '#3e5148',
  'silver shadow': '#b4b7be', 'natural titanium': '#b3ab9e', 'desert titanium': '#c9ab93', 'light gold': '#e6d6ba',
  'light violet': '#cbc3df', 'light gray': '#c9ccd0', 'light grey': '#c9ccd0', 'space black': '#35363c', 'space gray': '#55575f',
}

/** Read from the last word back, because the colour comes last: "Titanium Black", "Awesome Lavender". */
const WORDS: Record<string, string> = {
  black: '#33343a', obsidian: '#33343a', onyx: '#33343a', midnight: '#2b303c', charcoal: '#44464d', graphite: '#54565c', night: '#2b303c',
  white: '#eceded', starlight: '#ece6da', porcelain: '#ece8df', snow: '#eceded', pearl: '#ebe7e0', frost: '#c4cfe4', cloud: '#e6e8ea',
  silver: '#c6c9ce', moonstone: '#7f8894', platinum: '#cfd0d2', gray: '#8b8f98', grey: '#8b8f98', hazel: '#8c8f86', titanium: '#a8a59f',
  gold: '#dcc49a', sand: '#d9c3a5', beige: '#ddd0bc', cream: '#ebe2d0', champagne: '#e2d2b8', desert: '#c9ab93', bronze: '#a08468', brown: '#7b5e4c', coffee: '#6b5347',
  blue: '#5f7fa9', navy: '#33405f', indigo: '#5a6a9c', ultramarine: '#8b9ddb', cobalt: '#4a5a94', cyan: '#8fc4cf', teal: '#7fa9a6', turquoise: '#83bdb9', ocean: '#48708c', aqua: '#a3cfd3',
  green: '#7f9c86', sage: '#b9c6ac', mint: '#bcdccb', jade: '#c3d8c0', olive: '#7d8160', lime: '#c9d77d', lemongrass: '#dbe191', emerald: '#3f7560', forest: '#3e5148',
  purple: '#a897c4', violet: '#8f83bd', lavender: '#cbc3df', lilac: '#cfc2dd', iris: '#8a8fc9',
  pink: '#e8c5c8', rose: '#dfaaa9', peach: '#eac1a8', coral: '#e58e7b', red: '#a8433d', crimson: '#8a2f35', burgundy: '#6d3039',
  orange: '#d4783f', yellow: '#ecd982', copper: '#b47a58',
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) =>
  `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('')}`
const chroma = (hex: string) => Math.max(...rgb(hex)) - Math.min(...rgb(hex))
const mean = (hex: string) => rgb(hex).reduce((a, b) => a + b, 0) / 3

function colourOf(name: string): string | null {
  const n = name.toLowerCase()
  for (const [phrase, hex] of Object.entries(PHRASES)) if (n.includes(phrase)) return hex
  for (const w of n.split(/[^a-z]+/).reverse()) if (Object.hasOwn(WORDS, w)) return WORDS[w]
  return null
}

/** Slabs of phones whose colours we don't have take one of these, the same one every time. */
const UNKNOWN = ['#5a6a9c', '#d9b9a0', '#b9c6ac', '#c6c9ce', '#aecbdf', '#8f83bd']
const MOST = 7

/**
 * The colours a model is sold in, from its GSMArena colour list. A name we
 * can't place gets no swatch (it is still in the written list). The first
 * colour that isn't a grey leads, so a row of phones isn't a row of black.
 */
export function finishes(model: string, colours: string | null | undefined): Finish[] {
  const seen = new Set<string>()
  const found = (colours ?? '').split(/[,;/]/).flatMap((raw): Finish[] => {
    const name = raw.trim()
    const base = colourOf(name)
    if (!base || seen.has(base)) return []
    seen.add(base)
    return [{ name, base }]
  })
  if (found.length === 0) {
    const sum = [...model].reduce((a, c) => a + c.charCodeAt(0), 0)
    return [{ name: null, base: UNKNOWN[sum % UNKNOWN.length] }]
  }
  const lead = Math.max(0, found.findIndex((f) => chroma(f.base) > 24))
  return [found[lead], ...found.filter((_, i) => i !== lead)].slice(0, MOST)
}

/** `hex` mixed towards `to` until its mean channel reaches `target`. */
function toward(hex: string, to: string, target: number): string {
  const from = mean(hex)
  const end = mean(to)
  const t = from === end ? 0 : (target - from) / (end - from)
  return mix(hex, to, Math.min(0.92, Math.max(0, t)))
}

/**
 * The room a phone stands in, tinted by it: `wall` and `floor`, light and dark.
 * Two sets, not `light-dark()`: Safari before 17.5 would paint the plinths black.
 */
export function room(base: string) {
  const wall = toward(base, '#ffffff', 224)
  const night = toward(base, '#12131c', 48)
  const floor = mix(wall, base, 0.16)
  return {
    light: { '--wall': wall, '--wall-2': mix(wall, '#ffffff', 0.45), '--floor': floor, '--floor-2': mix(floor, '#2a2a44', 0.14) },
    dark: { '--wall': night, '--wall-2': mix(night, '#ffffff', 0.07), '--floor': mix(night, '#ffffff', 0.1), '--floor-2': mix(night, '#000000', 0.18) },
  }
}

/** The shades one finish needs in a drawing. */
export function shades(base: string) {
  const pale = mean(base) > 215
  const frame = pale ? '#cfd2d6' : base
  return {
    '--f-hi': mix(base, '#ffffff', pale ? 0.7 : mean(base) < 130 ? 0.24 : 0.42),
    '--f-mid': base,
    '--f-lo': mix(base, '#12131f', pale ? 0.16 : mean(base) < 130 ? 0.42 : 0.3),
    '--f-fh': mix(frame, '#ffffff', 0.62),
    '--f-fm': mix(frame, '#1a1b26', 0.14),
    '--f-fl': mix(frame, '#12131f', 0.5),
    '--f-ink': mean(base) > 140 ? mix(base, '#12131f', 0.78) : '#ffffff',
  }
}

/** What a list row needs to draw its small phone: short keys, because every row carries one. */
export type Thumb = { back: Back; label: string; base: string }

export function thumb(brand: string, model: string, colours: string | null | undefined): Thumb {
  const { back, label } = phoneLook(brand, model)
  return { back, label, base: finishes(model, colours)[0].base }
}
