import { useEffect, useState } from 'react'
import { loadPortraits } from '../three/mayorPortraits'

// The mayors' portraits, once they have been drawn. Empty until then.
export function useMayorPortraits() {
  const [portraits, setPortraits] = useState<Record<string, string>>({})

  useEffect(() => {
    let cancelled = false
    loadPortraits()
      .then((drawn) => {
        if (!cancelled) setPortraits(drawn)
      })
      .catch(() => {
        // No portraits is fine: the cards still show names and numbers.
      })
    return () => {
      cancelled = true
    }
  }, [])

  return portraits
}
