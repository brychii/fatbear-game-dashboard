import { describe, expect, it } from 'vitest'
import { busiestDay, insights, perHour, ratio, secondsUntilReset, shareOfYesterday, todayAndYesterday } from '../src/insights'
import type { Counters, GameTotals } from '../src/types'

const counters = (over: Partial<Counters> = {}): Counters => ({
  fishEaten: 0, lb: 0, coins: 0, fishSold: 0, boxes: 0, levelUps: 0, bossHelps: 0, trades: 0, ...over,
})
const day = (date: string, fishEaten: number) => ({ date, totals: counters({ fishEaten }) })

describe('ratio', () => {
  it('divides', () => expect(ratio(10, 4)).toBe(2.5))
  it('gives null, not Infinity, when dividing by zero', () => expect(ratio(10, 0)).toBeNull())
})

describe('shareOfYesterday', () => {
  it('is the fraction of yesterday reached so far', () => expect(shareOfYesterday(250, 1000)).toBe(0.25))
  it('stops at 1 once today has passed yesterday', () => expect(shareOfYesterday(1500, 1000)).toBe(1))
  it('is null when there was nothing yesterday', () => expect(shareOfYesterday(50, 0)).toBeNull())
})

describe('todayAndYesterday', () => {
  it('takes the last two days of the list', () => {
    const days = [day('2026-12-16', 1), day('2026-12-17', 2), day('2026-12-18', 3)]
    const { today, yesterday } = todayAndYesterday(days)
    expect(today?.date).toBe('2026-12-18')
    expect(yesterday?.date).toBe('2026-12-17')
  })
  it('copes with an empty list', () => expect(todayAndYesterday([])).toEqual({ today: null, yesterday: null }))
})

describe('busiestDay', () => {
  it('finds the day with the most fish', () => {
    const days = [day('2026-12-16', 14_000), day('2026-12-17', 38_000), day('2026-12-18', 4_000)]
    expect(busiestDay(days, 'fishEaten')?.date).toBe('2026-12-17')
  })
  it('is null when nothing happened on any day', () => {
    expect(busiestDay([day('2026-12-16', 0), day('2026-12-17', 0)], 'fishEaten')).toBeNull()
  })
})

describe('perHour', () => {
  it('spreads a total over the hours since counting began', () => {
    expect(perHour(7200, 1000, 1000 + 36 * 3600)).toBe(200)
  })
  it('is null before counting has started', () => expect(perHour(100, null, 5000)).toBeNull())
})

describe('secondsUntilReset', () => {
  it('counts down to midnight UTC', () => {
    const sixAm = Date.UTC(2026, 11, 18, 6) / 1000
    expect(secondsUntilReset(sixAm)).toBe(18 * 3600)
  })
})

describe('insights', () => {
  const totals: GameTotals = {
    since: 0,
    updated: null,
    totals: counters({ fishEaten: 60_000, lb: 150_000_000, coins: 30_000_000, fishSold: 60_000, levelUps: 2_000 }),
    days: [day('2026-12-17', 38_000), day('2026-12-18', 4_000)],
  }

  it('works out the averages', () => {
    const facts = insights(totals, 48 * 3600)
    expect(facts.averageFishLb).toBe(2500)
    expect(facts.coinsPerFishSold).toBe(500)
    expect(facts.fishPerLevelUp).toBe(30)
    expect(facts.fishPerHour).toBe(1250)
  })

  it('scales the totals against a blue whale and a real bear', () => {
    const facts = insights(totals, 48 * 3600)
    expect(facts.blueWhales).toBe(500) // 150M LB at 300,000 LB each
    expect(facts.bearDays).toBe(2000) // 60,000 fish at 30 a day
  })
})
