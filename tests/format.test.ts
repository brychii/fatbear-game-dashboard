import { describe, expect, it } from 'vitest'
import { bigNumber } from '../src/format'

describe('bigNumber', () => {
  it('writes numbers under a million in full, with commas', () => {
    expect(bigNumber(14_551)).toBe('14,551')
    expect(bigNumber(999_999)).toBe('999,999')
  })

  it('rounds away decimals on small numbers', () => {
    expect(bigNumber(25256.3)).toBe('25,256')
  })

  it('shortens millions and billions', () => {
    expect(bigNumber(35_054_010)).toBe('35.1M')
    expect(bigNumber(91_200_000_000)).toBe('91.2B')
  })
})
