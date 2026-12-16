import { useEffect, useState } from 'react'
import { fetchStoreItems } from '../api/roblox'
import { storeItems as savedItems } from '../data/storeItems'
import type { LoadStatus, StoreItem } from '../types'

// Starts with the saved list so the page is never empty, then swaps in the
// live list from Roblox. If Roblox cannot be reached, the saved list stays.
export function useStoreItems() {
  const [items, setItems] = useState<StoreItem[]>(savedItems)
  const [status, setStatus] = useState<LoadStatus>('loading')

  useEffect(() => {
    let cancelled = false

    fetchStoreItems(savedItems)
      .then((live) => {
        if (cancelled) return
        setItems(live)
        setStatus('live')
      })
      .catch(() => {
        if (!cancelled) setStatus('offline')
      })

    return () => {
      cancelled = true
    }
  }, [])

  return { items, status }
}
