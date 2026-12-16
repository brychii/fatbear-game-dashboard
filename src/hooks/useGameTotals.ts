import { useEffect, useState } from 'react'
import type { GameTotals, LoadStatus } from '../types'

const REFRESH_MS = 60_000

// Loads the game-wide totals and sales from this site's own server function
// and refreshes them every minute.
export function useGameTotals() {
  const [totals, setTotals] = useState<GameTotals | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch('/api/stats')
        if (!response.ok) throw new Error(`Stats request failed: ${response.status}`)
        const fresh = (await response.json()) as GameTotals
        if (cancelled) return
        setTotals(fresh)
        setStatus('live')
      } catch {
        if (!cancelled) setStatus('offline')
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return { totals, status }
}
