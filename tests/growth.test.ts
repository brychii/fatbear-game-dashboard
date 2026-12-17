import { describe, expect, it } from 'vitest'
import { growthFor, stageFor, STAGE_NAMES } from '../src/three/growth'

describe('growthFor', () => {
  it('starts at normal size', () => {
    expect(growthFor(0)).toEqual({ scale: 1, fat: 1 })
  })

  it('matches the table exactly at a stage boundary', () => {
    expect(growthFor(100)).toEqual({ scale: 1.18, fat: 1.14 })
  })

  it('blends evenly between two stages', () => {
    // 62.5 LB is halfway between the 25 LB and 100 LB stages.
    const { scale, fat } = growthFor(62.5)
    expect(scale).toBeCloseTo((1.08 + 1.18) / 2)
    expect(fat).toBeCloseTo((1.06 + 1.14) / 2)
  })

  it('never shrinks as weight goes up', () => {
    const weights = [0, 10, 25, 99, 100, 500, 2500, 9999, 100_000, 999_999, 1_000_000]
    const scales = weights.map((lb) => growthFor(lb).scale)
    expect([...scales].sort((a, b) => a - b)).toEqual(scales)
  })

  it('stops growing past the biggest stage', () => {
    expect(growthFor(5_000_000)).toEqual(growthFor(1_000_000))
  })
})

describe('stageFor', () => {
  it('names the first and last stages', () => {
    expect(stageFor(0).name).toBe('Cub')
    expect(stageFor(1_000_000).name).toBe('Fat Bear King')
  })

  it('moves up exactly at a threshold, not before', () => {
    expect(stageFor(24.9).index).toBe(0)
    expect(stageFor(25).index).toBe(1)
  })

  it('reports progress towards the next stage', () => {
    const stage = stageFor(62.5) // halfway from 25 to 100
    expect(stage.progress).toBeCloseTo(0.5)
    expect(stage.next?.lb).toBe(100)
  })

  it('has no next stage at the top', () => {
    const top = stageFor(2_000_000)
    expect(top.next).toBeNull()
    expect(top.progress).toBe(1)
  })

  it('has one name per stage', () => {
    expect(STAGE_NAMES).toHaveLength(8)
    expect(new Set(STAGE_NAMES).size).toBe(8)
  })
})
