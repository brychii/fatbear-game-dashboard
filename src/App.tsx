import { useCallback, useMemo, useState } from 'react'
import { estimateEarnings } from './estimate'
import { useLiveStats } from './hooks/useLiveStats'
import { useMayor } from './hooks/useMayor'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useStoreItems } from './hooks/useStoreItems'
import { playEat } from './sound'
import { stageFor } from './three/growth'
import { HATS } from './three/hats'
import type { HatId, ItemKind, SortKey } from './types'
import { Badges } from './components/Badges'
import { Filters } from './components/Filters'
import { Hero } from './components/Hero'
import { ItemGrid } from './components/ItemGrid'
import { LiveStats } from './components/LiveStats'
import { MayorElection } from './components/MayorElection'
import { PriceChart } from './components/PriceChart'
import { RevenueEstimator } from './components/RevenueEstimator'
import { SummaryCards } from './components/SummaryCards'
import { Wardrobe } from './components/Wardrobe'

// App owns all the state and passes it down to the components as props.
export default function App() {
  // Data that comes from Roblox. Each hook handles its own loading and errors.
  const { stats, status: statsStatus } = useLiveStats()
  const { items: storeItems, status: storeStatus } = useStoreItems()
  const { election, status: electionStatus } = useMayor()

  // Filter settings reset on refresh, so plain useState is enough.
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<ItemKind | 'all'>('all')
  const [sort, setSort] = useState<SortKey>('price-desc')

  // These are worth keeping between visits, so they are saved in the browser.
  const [selectedIds, setSelectedIds] = useLocalStorage<number[]>('fatbear.selectedIds', [])
  const [feePercent, setFeePercent] = useLocalStorage('fatbear.fee', 30)
  const [buyers, setBuyers] = useLocalStorage('fatbear.buyers', 100)
  const [hat, setHat] = useLocalStorage<HatId>('fatbear.hat', 'none')

  // The feeding game: weight gained from salmon, how many were eaten, which
  // hats have been tried, and whether sound is on.
  const [snackLb, setSnackLb] = useLocalStorage('fatbear.snackLb', 0)
  const [eaten, setEaten] = useLocalStorage('fatbear.eaten', { salmon: 0, golden: 0 })
  const [hatsWorn, setHatsWorn] = useLocalStorage<HatId[]>('fatbear.hatsWorn', [])
  const [soundOn, setSoundOn] = useLocalStorage('fatbear.sound', true)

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

  // The bear's weight is the estimated earnings plus everything it has eaten.
  const weightLb = earned + snackLb

  // Called by the 3D scene at the moment of each bite. Returns the weight gained.
  const handleEat = useCallback(
    (golden: boolean) => {
      const gained = golden ? 50 : 5
      setSnackLb((current) => current + gained)
      setEaten((current) => ({ salmon: current.salmon + 1, golden: current.golden + (golden ? 1 : 0) }))
      if (soundOn) playEat(golden)
      return gained
    },
    [setSnackLb, setEaten, soundOn],
  )

  function chooseHat(next: HatId) {
    setHat(next)
    if (next !== 'none' && !hatsWorn.includes(next)) setHatsWorn([...hatsWorn, next])
  }

  const stageIndex = stageFor(weightLb).index
  const hatCount = Object.keys(HATS).length
  // Hats tried so far, counting the one the bear has on now.
  const hatsTried = new Set(hat === 'none' ? hatsWorn : [...hatsWorn, hat]).size
  const badges = [
    { name: 'First Bite', how: 'Feed the bear a salmon', earned: eaten.salmon >= 1 },
    { name: 'Fish Feast', how: 'Feed the bear 25 salmon', earned: eaten.salmon >= 25 },
    { name: 'Gold Rush', how: 'Catch a golden salmon', earned: eaten.golden >= 1 },
    { name: 'Dressed Up', how: 'Put a hat on the bear', earned: hatsTried >= 1 },
    { name: 'Fashion Bear', how: `Try all ${hatCount} hats`, earned: hatsTried >= hatCount },
    { name: 'Shopkeeper', how: 'Add 3 store items to the estimate', earned: selectedItems.length >= 3 },
    { name: 'Chunky', how: 'Grow the bear to 100 LB', earned: stageIndex >= 2 },
    { name: 'Giant', how: 'Grow the bear to 10,000 LB', earned: stageIndex >= 5 },
  ]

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
        weightLb={weightLb}
        feedCount={feedCount}
        hat={hat}
        soundOn={soundOn}
        onFeed={() => setFeedCount((count) => count + 1)}
        onEat={handleEat}
        onToggleSound={() => setSoundOn(!soundOn)}
      />

      <Wardrobe hat={hat} onChange={chooseHat} />

      <LiveStats stats={stats} status={statsStatus} />

      <MayorElection election={election} status={electionStatus} />

      <Badges
        badges={badges}
        salmonEaten={eaten.salmon}
        goldenEaten={eaten.golden}
        onDiet={() => setSnackLb(0)}
      />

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
