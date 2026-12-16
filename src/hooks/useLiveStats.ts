import { useEffect, useState } from 'react'
import { fetchGameStats } from '../api/roblox'
import type { GameStats, LoadStatus } from '../types'

const REFRESH_MS = 30_000

// Loads the game's live numbers and refreshes them every 30 seconds.
export function useLiveStats() {
  const [stats, setStats] = useState<GameStats | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')

  useEffect(() => {
    let cancelled = false // set when the component leaves, so a late reply is ignored

    async function load() {
      try {
        const fresh = await fetchGameStats()
        if (cancelled) return
        setStats(fresh)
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

  return { stats, status }
}
