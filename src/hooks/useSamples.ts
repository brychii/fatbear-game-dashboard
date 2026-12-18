import { useEffect, useState } from 'react'
import type { Sample } from '../types'

const KEEP = 480 // four hours of 30-second readings

// Remembers each new reading of a live number with the time it arrived, so
// the page can draw how the number has moved since it was opened.
export function useSamples(value: number | null, stamp: unknown) {
  const [samples, setSamples] = useState<Sample[]>([])

  useEffect(() => {
    if (value === null) return
    setSamples((current) => [...current, { t: Math.floor(Date.now() / 1000), value }].slice(-KEEP))
    // `stamp` changes on every refresh, so a reading is kept even when the number is unchanged.
  }, [value, stamp])

  return samples
}
