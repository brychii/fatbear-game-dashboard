import type { StoreItem } from './types'

// The maths behind the revenue estimate, kept in one place so the
// estimator panel and the bear scene always agree.
export function estimateEarnings(selected: StoreItem[], buyers: number, feePercent: number) {
  const perBuyer = selected.reduce((sum, item) => sum + item.price, 0)
  const gross = perBuyer * buyers
  const earned = Math.floor(gross * (1 - feePercent / 100))
  return { perBuyer, gross, earned }
}
