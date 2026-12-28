import { rupees, type HistoryPoint } from './prices'

/**
 * Is today a good day to buy? Where today's cheapest in-stock price sits
 * between the lowest and highest daily lows on record (90 days at most).
 *
 * It says what the price has done, never what it will do. Nothing is said with
 * fewer than MIN_DAYS on record, when nothing is in stock, or when a day sits
 * so far from the usual price that it was likely a listing matched to the wrong
 * phone: one such day would call every normal price "high" for 90 days.
 */

export const MIN_DAYS = 14
/** A range narrower than this share of the low is a price that has not moved. */
const FLAT = 0.03
/** As in deals.ts: further than this from the median is more likely an error than a price. */
const IMPLAUSIBLE = 0.3

export type Verdict = {
  kind: 'low' | 'middle' | 'high' | 'flat'
  lowLkr: number
  highLkr: number
  /** 0 at the low, 100 at the high. */
  position: number
  /** "90-day", or "65-day" while we have less. */
  window: string
  /** The line beside the price. */
  headline: string
  detail: string
  /** The chart's heading. */
  title: string
}

const DAY = 86_400_000
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)

export function priceVerdict(points: HistoryPoint[], currentLkr: number | null): Verdict | null {
  if (currentLkr === null || points.length < MIN_DAYS) return null
  const lows = points.map((p) => p.anyLkr)
  const lowLkr = Math.min(currentLkr, ...lows)
  const highLkr = Math.max(currentLkr, ...lows)
  const sorted = [...lows].sort((a, b) => a - b)
  const usual = sorted[sorted.length >> 1]
  if (lowLkr < usual * (1 - IMPLAUSIBLE) || highLkr > usual / (1 - IMPLAUSIBLE)) return null
  const window = `${Math.min(90, daysBetween(points[0].day, points[points.length - 1].day) + 1)}-day`
  const spread = highLkr - lowLkr
  const position = spread === 0 ? 0 : Math.round((100 * (currentLkr - lowLkr)) / spread)
  const base = { lowLkr, highLkr, position, window }
  const above = `${rupees(currentLkr - lowLkr)} above the ${window} low.`

  if (spread < lowLkr * FLAT) {
    return { ...base, kind: 'flat', headline: 'Steady price.', detail: `It has barely moved in ${window.replace('-day', ' days')}.`, title: 'The price is holding steady' }
  }
  if (position <= 20) {
    const detail = currentLkr === lowLkr ? `The lowest in ${window.replace('-day', ' days')}.` : above
    return { ...base, kind: 'low', headline: 'Low right now. Good time to buy.', detail, title: 'A good time to buy' }
  }
  if (position >= 75) {
    return { ...base, kind: 'high', headline: 'High right now. Wait if you can.', detail: above, title: 'Not the best time to buy' }
  }
  return { ...base, kind: 'middle', headline: 'Middle of its usual range.', detail: above, title: 'An average price right now' }
}
