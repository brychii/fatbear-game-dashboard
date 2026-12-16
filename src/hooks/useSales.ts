import { useCallback, useEffect, useState } from 'react'
import type { SalesData, SalesStatus } from '../types'

const STORAGE_KEY = 'fatbear.salesPassword'
const REFRESH_MS = 60_000

// The Sales tab's data. Sales figures are private, so the server only sends
// them when the request carries the right password. The password is kept for
// this browser tab only (sessionStorage) so a refresh doesn't ask again.
export function useSales() {
  const [password, setPassword] = useState(() => sessionStorage.getItem(STORAGE_KEY) ?? '')
  const [data, setData] = useState<SalesData | null>(null)
  const [status, setStatus] = useState<SalesStatus>(password ? 'loading' : 'locked')

  useEffect(() => {
    if (!password) return
    let cancelled = false

    async function load() {
      try {
        const response = await fetch('/api/sales', { headers: { 'x-dashboard-password': password } })
        if (cancelled) return
        if (response.status === 401) {
          sessionStorage.removeItem(STORAGE_KEY)
          setData(null)
          setStatus('wrong')
          setPassword('')
          return
        }
        if (!response.ok) throw new Error(`Sales request failed: ${response.status}`)
        const fresh = (await response.json()) as SalesData
        if (cancelled) return
        sessionStorage.setItem(STORAGE_KEY, password)
        setData(fresh)
        setStatus('open')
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
  }, [password])

  const unlock = useCallback((typed: string) => {
    setStatus('loading')
    setPassword(typed)
  }, [])

  const lock = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY)
    setData(null)
    setPassword('')
    setStatus('locked')
  }, [])

  return { data, status, unlock, lock }
}
