import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { HistoryPoint } from './prices'
import { MIN_DAYS, priceVerdict } from './verdict'

const days = (prices: number[]): HistoryPoint[] =>
  prices.map((anyLkr, i) => ({ day: new Date(Date.UTC(2026, 9, 24 + i)).toISOString().slice(0, 10), anyLkr, companyLkr: null }))
const range = [...Array(10).fill(100_000), ...Array(10).fill(140_000)]

test('near the high says wait, near the low says buy, between says neither', () => {
  assert.equal(priceVerdict(days(range), 135_000)?.kind, 'high')
  assert.equal(priceVerdict(days(range), 100_000)?.kind, 'low')
  assert.equal(priceVerdict(days(range), 120_000)?.kind, 'middle')
})

test('today counts: a price under everything on record is the low', () => {
  const v = priceVerdict(days(range), 99_000)
  assert.equal(v?.lowLkr, 99_000)
  assert.equal(v?.position, 0)
  assert.equal(v?.detail, 'The lowest in 20 days.')
})

test('a price that has not moved is steady, not a good time to buy', () => {
  assert.equal(priceVerdict(days(Array(20).fill(100_000)), 100_000)?.kind, 'flat')
  assert.equal(priceVerdict(days(Array(20).fill(100_000)), 101_000)?.kind, 'flat')
})

test('the window is the days we have, never a claimed 90', () => {
  assert.equal(priceVerdict(days(range), 120_000)?.window, '20-day')
  assert.equal(priceVerdict(days(Array(95).fill(1).map((_, i) => 100_000 + i * 500)), 120_000)?.window, '90-day')
})

test('nothing is said with too little history or nothing in stock', () => {
  assert.equal(priceVerdict(days(range.slice(0, MIN_DAYS - 1)), 100_000), null)
  assert.equal(priceVerdict(days(range), null), null)
})

test('one wildly low or high day is likely a matching error, so nothing is said', () => {
  const steady: number[] = Array(20).fill(300_000)
  assert.equal(priceVerdict(days([...steady, 90_000]), 300_000), null)
  assert.equal(priceVerdict(days([...steady, 600_000]), 300_000), null)
})
