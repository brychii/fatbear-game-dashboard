import { describe, expect, it } from 'vitest'
import { estimateEarnings } from '../src/estimate'
import type { StoreItem } from '../src/types'

const item = (price: number): StoreItem => ({
  id: 'x', robloxId: price, name: 'Item', kind: 'pass', category: 'Utility', price, description: '',
})

describe('estimateEarnings', () => {
  it('adds up the selected prices for one buyer', () => {
    expect(estimateEarnings([item(100), item(49)], 1, 0).perBuyer).toBe(149)
  })

  it('multiplies by the number of buyers and takes off the platform fee', () => {
    const result = estimateEarnings([item(100), item(200)], 10, 30)
    expect(result.gross).toBe(3000)
    expect(result.earned).toBe(2100)
  })

  it('rounds earnings down, because Robux are whole numbers', () => {
    // 49 x 3 buyers = 147; 70% of that is 102.9
    expect(estimateEarnings([item(49)], 3, 30).earned).toBe(102)
  })

  it('is zero when nothing is selected', () => {
    expect(estimateEarnings([], 100, 30)).toEqual({ perBuyer: 0, gross: 0, earned: 0 })
  })

  it('earns nothing at a 100% fee', () => {
    expect(estimateEarnings([item(299)], 100, 100).earned).toBe(0)
  })
})
