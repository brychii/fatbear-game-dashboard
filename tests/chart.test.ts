import { describe, expect, it } from 'vitest'
import { averageOf, nearestIndex, niceTicks, peakOf, timeTicks } from '../src/chart'

describe('niceTicks', () => {
  it('uses round steps that reach past the largest value', () => {
    expect(niceTicks(34)).toEqual([0, 10, 20, 30, 40])
    expect(niceTicks(180)).toEqual([0, 50, 100, 150, 200])
  })
  it('never uses a step smaller than one player', () => {
    expect(niceTicks(2)).toEqual([0, 1, 2])
    expect(niceTicks(0)).toEqual([0, 1])
  })
})

describe('nearestIndex', () => {
  const points = [{ t: 0 }, { t: 600 }, { t: 1200 }]
  it('finds the reading closest to a time', () => {
    expect(nearestIndex(points, 250)).toBe(0)
    expect(nearestIndex(points, 350)).toBe(1)
  })
  it('stays inside the list for times off either end', () => {
    expect(nearestIndex(points, -500)).toBe(0)
    expect(nearestIndex(points, 99_999)).toBe(2)
  })
})

describe('timeTicks', () => {
  it('lands on round hours across a day', () => {
    const ticks = timeTicks(1000, 1000 + 86400, 6)
    expect(ticks.every((tick) => tick % 3600 === 0)).toBe(true)
    expect(ticks.length).toBeGreaterThan(2)
    expect(ticks.length).toBeLessThanOrEqual(7)
  })
  it('uses minutes for a short span', () => {
    expect(timeTicks(0, 600, 5)).toEqual([0, 300, 600])
  })
})

describe('peakOf and averageOf', () => {
  const points = [{ value: 4 }, { value: 10 }, { value: 7 }]
  it('finds the peak and the average', () => {
    expect(peakOf(points)).toBe(10)
    expect(averageOf(points)).toBe(7)
  })
  it('gives zero for an empty list', () => {
    expect(peakOf([])).toBe(0)
    expect(averageOf([])).toBe(0)
  })
})
