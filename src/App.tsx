import { useMemo, useState } from 'react'
import { estimateEarnings } from './estimate'
import { useLiveStats } from './hooks/useLiveStats'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useStoreItems } from './hooks/useStoreItems'
import type { HatId, ItemKind, SortKey } from './types'
import { Filters } from './components/Filters'
import { Hero } from './components/Hero'
import { ItemGrid } from './components/ItemGrid'
import { LiveStats } from './components/LiveStats'
import { PriceChart } from './components/PriceChart'
import { RevenueEstimator } from './components/RevenueEstimator'
import { SummaryCards } from './components/SummaryCards'
import { Wardrobe } from './components/Wardrobe'

// App owns all the state and passes it down to the components as props.
export default function App() {
  // Data that comes from Roblox. Each hook handles its own loading and errors.
  const { stats, status: statsStatus } = useLiveStats()
  const { items: storeItems, status: storeStatus } = useStoreItems()

  // Filter settings reset on refresh, so plain useState is enough.
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<ItemKind | 'all'>('all')
  const [sort, setSort] = useState<SortKey>('price-desc')

  // These are worth keeping between visits, so they are saved in the browser.
  const [selectedIds, setSelectedIds] = useLocalStorage<number[]>('fatbear.selectedIds', [])
  const [feePercent, setFeePercent] = useLocalStorage('fatbear.fee', 30)
  const [buyers, setBuyers] = useLocalStorage('fatbear.buyers', 100)
  const [hat, setHat] = useLocalStorage<HatId>('fatbear.hat', 'none')

  // Goes up by one each time the bear should be thrown a salmon.
  const [feedCount, setFeedCount] = useState(0)

  // Work out which items to show. useMemo re-runs this only when an input changes.
  const visibleItems = useMemo(() => {
    const term = search.trim().toLowerCase()

    const filtered = storeItems.filter((item) => {
      const matchesKind = kind === 'all' || item.kind === kind
      const matchesSearch =
        term === '' ||
        item.name.toLowerCase().includes(term) ||
        item.description.toLowerCase().includes(term)
      return matchesKind && matchesSearch
    })

    // Copy before sorting so the original array is never changed.
    return [...filtered].sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name)
      return sort === 'price-asc' ? a.price - b.price : b.price - a.price
    })
  }, [storeItems, search, kind, sort])

  // Everything below is derived from state, so it is calculated, not stored.
  const selectedItems = storeItems.filter((item) => selectedIds.includes(item.robloxId))
  const { perBuyer, gross, earned } = estimateEarnings(selectedItems, buyers, feePercent)

  // Add the id if it is missing, remove it if it is already there.
  function toggleSelected(robloxId: number) {
    const adding = !selectedIds.includes(robloxId)
    setSelectedIds((current) =>
      adding ? [...current, robloxId] : current.filter((existing) => existing !== robloxId),
    )
    if (adding) setFeedCount((count) => count + 1)
  }

  return (
    <main className="app">
      <Hero
        weightLb={earned}
        feedCount={feedCount}
        hat={hat}
        onFeed={() => setFeedCount((count) => count + 1)}
      />

      <Wardrobe hat={hat} onChange={setHat} />

      <LiveStats stats={stats} status={statsStatus} />

      <div className="section-title">
        <h2>Store</h2>
        <span className={`source is-${storeStatus}`}>
          {storeStatus === 'live' && 'Live prices from Roblox'}
          {storeStatus === 'loading' && 'Checking Roblox for current prices…'}
          {storeStatus === 'offline' && 'Roblox unavailable: showing saved prices'}
        </span>
      </div>

      <SummaryCards items={visibleItems} />

      <Filters
        search={search}
        kind={kind}
        sort={sort}
        onSearchChange={setSearch}
        onKindChange={setKind}
        onSortChange={setSort}
      />

      <div className="layout">
        <ItemGrid items={visibleItems} selectedIds={selectedIds} onToggle={toggleSelected} />

        <aside>
          <RevenueEstimator
            selected={selectedItems}
            perBuyer={perBuyer}
            gross={gross}
            earned={earned}
            feePercent={feePercent}
            buyers={buyers}
            onFeeChange={setFeePercent}
            onBuyersChange={setBuyers}
            onRemove={toggleSelected}
            onClear={() => setSelectedIds([])}
          />
          <PriceChart items={visibleItems} />
        </aside>
      </div>
    </main>
  )
}
