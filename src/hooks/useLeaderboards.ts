import { useEffect, useState } from 'react'
import type { Board } from '../types'

const REFRESH_MS = 120_000

// Loads the game's leaderboards and refreshes them every two minutes.
// Stays empty if they can't be read, and the panel simply isn't shown.
export function useLeaderboards() {
  const [boards, setBoards] = useState<Board[]>([])

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch('/api/leaderboards')
        if (!response.ok) return
        const fresh = (await response.json()) as { boards: Board[] }
        if (!cancelled) setBoards(fresh.boards)
      } catch {
        // Keep whatever was showing.
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return boards
}
