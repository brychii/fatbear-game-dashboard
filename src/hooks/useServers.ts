import { useEffect, useState } from 'react'
import { fetchServers } from '../api/roblox'
import type { GameServer } from '../types'

const REFRESH_MS = 60_000

// Loads the list of running servers from Roblox and refreshes it every minute.
// Null while loading or if Roblox can't be reached.
export function useServers() {
  const [servers, setServers] = useState<GameServer[] | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const fresh = await fetchServers()
        if (!cancelled) setServers(fresh)
      } catch {
        // Keep the last list on screen.
      }
    }

    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => {
      cancelled = true
      clearInterval(timer)
    }
  }, [])

  return servers
}
