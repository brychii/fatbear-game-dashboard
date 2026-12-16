import { useEffect, useState } from 'react'
import type { Election, LoadStatus } from '../types'

const REFRESH_MS = 60_000

// Loads the mayor election from this site's own server function and refreshes
// it every minute. The function, not the browser, talks to Roblox, because
// reading the game's saved data needs a private key.
export function useMayor() {
  const [election, setElection] = useState<Election | null>(null)
  const [status, setStatus] = useState<LoadStatus>('loading')

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const response = await fetch('/api/mayor')
        if (!response.ok) throw new Error(`Election request failed: ${response.status}`)
        const fresh = (await response.json()) as Election
        if (cancelled) return
        setElection(fresh)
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

  return { election, status }
}
