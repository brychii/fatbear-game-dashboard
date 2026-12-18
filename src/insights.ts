import type { Counters, GameTotals } from './types'

// Numbers worked out from the game's raw counters: averages, pace, day-to-day
// comparisons, and a couple of real-world yardsticks. Kept as plain functions
// so they are easy to test.

// Rough real-world figures, used only to give the big numbers some scale.
export const BLUE_WHALE_LB = 300_000 // a large blue whale weighs about 300,000 lb
export const SALMON_PER_BEAR_DAY = 30 // a brown bear at peak season can eat around 30 salmon a day

// a / b, or null when b is zero, so the page can show a dash instead of "Infinity".
export function ratio(a: number, b: number) {
  return b > 0 ? a / b : null
}

// Today and yesterday, taken from the end of the seven-day list.
export function todayAndYesterday(days: GameTotals['days']) {
  return { today: days.at(-1) ?? null, yesterday: days.at(-2) ?? null }
}

// How far through today's total is compared with all of yesterday, as a
// fraction capped at 1. Null when there is no yesterday to compare with.
export function shareOfYesterday(today: number, yesterday: number) {
  return yesterday > 0 ? Math.min(1, today / yesterday) : null
}

// The day with the most of one counter. Null if every day is zero.
export function busiestDay(days: GameTotals['days'], counter: keyof Counters) {
  const best = days.reduce<GameTotals['days'][number] | null>(
    (top, day) => (day.totals[counter] > (top?.totals[counter] ?? 0) ? day : top),
    null,
  )
  return best
}

// Per-hour pace since counting began.
export function perHour(total: number, sinceSeconds: number | null, nowSeconds: number) {
  if (sinceSeconds === null) return null
  const hours = (nowSeconds - sinceSeconds) / 3600
  return hours > 0 ? total / hours : null
}

// Seconds until the daily counters reset, which is midnight UTC.
export function secondsUntilReset(nowSeconds: number) {
  return 86400 - (nowSeconds % 86400)
}

// The headline comparisons shown in the "By the numbers" panel.
export function insights(totals: GameTotals, nowSeconds: number) {
  const all = totals.totals
  return {
    averageFishLb: ratio(all.lb, all.fishEaten),
    coinsPerFishSold: ratio(all.coins, all.fishSold),
    fishPerLevelUp: ratio(all.fishEaten, all.levelUps),
    fishPerHour: perHour(all.fishEaten, totals.since, nowSeconds),
    blueWhales: all.lb / BLUE_WHALE_LB,
    bearDays: all.fishEaten / SALMON_PER_BEAR_DAY,
    busiest: busiestDay(totals.days, 'fishEaten'),
  }
}
