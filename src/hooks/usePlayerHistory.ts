import { useEffect, useState } from 'react'
import type { PlayerHistory } from '../types'

const REFRESH_MS = 120_000

// Loads the recorded player counts from this site's own server function
// and refreshes them every two minutes. Null until the game has recorded some.
export function usePlayerHistory() {
  const [history, setHistory] = useState<PlayerHistory | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch('/api/players')
        if (!response.ok) return
        const fresh = (await response.json()) as PlayerHistory
        if (!cancelled) setHistory(fresh)
      } catch {
        // Keep whatever was loaded before.
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return history
}
