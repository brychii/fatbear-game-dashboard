import { useCallback, useEffect, useMemo, useState } from 'react'
import { estimateEarnings } from './estimate'
import { useLiveStats } from './hooks/useLiveStats'
import { useLeaderboards } from './hooks/useLeaderboards'
import { useGameTotals } from './hooks/useGameTotals'
import { useMayor } from './hooks/useMayor'
import { usePlayerHistory } from './hooks/usePlayerHistory'
import { useSamples } from './hooks/useSamples'
import { useServers } from './hooks/useServers'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useSales } from './hooks/useSales'
import { useStoreItems } from './hooks/useStoreItems'
import { playEat, playPoke } from './sound'
import { stageFor } from './three/growth'
import { HAT_ORDER } from './three/hats'
import type { HatId, ItemKind, SortKey, TabId } from './types'
import { Filters } from './components/Filters'
import { FunStats } from './components/FunStats'
import { Hero } from './components/Hero'
import { Insights } from './components/Insights'
import { ItemGrid } from './components/ItemGrid'
import { Leaderboards } from './components/Leaderboards'
import { LiveStats } from './components/LiveStats'
import { MayorElection } from './components/MayorElection'
import { Players } from './components/Players'
import { PriceChart } from './components/PriceChart'
import { RevenueEstimator } from './components/RevenueEstimator'
import { Sales } from './components/Sales'
import { SummaryCards } from './components/SummaryCards'
import { Tabs } from './components/Tabs'
import { Today } from './components/Today'
import { Wardrobe } from './components/Wardrobe'

// App owns all the state and passes it down to the components as props.
export default function App() {
  // Data that comes from Roblox. Each hook handles its own loading and errors.
  const { stats, status: statsStatus } = useLiveStats()
  const { items: storeItems, status: storeStatus } = useStoreItems()
  const { election, status: electionStatus } = useMayor()
  const { totals, status: totalsStatus } = useGameTotals()
  const sales = useSales()
  const boards = useLeaderboards()
  const playerHistory = usePlayerHistory()
  const servers = useServers()
  // Every refresh of the live numbers is kept, to draw players online since the page was opened.
  const playerSamples = useSamples(stats?.playing ?? null, stats)

  // Which tab of the lower half is showing.
  const [tab, setTab] = useState<TabId>('live')

  // Filter settings reset on refresh, so plain useState is enough.
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<ItemKind | 'all'>('all')
  const [sort, setSort] = useState<SortKey>('price-desc')

  // These are worth keeping between visits, so they are saved in the browser.
  const [selectedIds, setSelectedIds] = useLocalStorage<number[]>('fatbear.selectedIds', [])
  const [feePercent, setFeePercent] = useLocalStorage('fatbear.fee', 30)
  const [buyers, setBuyers] = useLocalStorage('fatbear.buyers', 100)
  const [hat, setHat] = useLocalStorage<HatId>('fatbear.hat', 'none')

  // The feeding game: weight gained from salmon, and whether sound is on.
  const [snackLb, setSnackLb] = useLocalStorage('fatbear.snackLb', 0)
  const [soundOn, setSoundOn] = useLocalStorage('fatbear.sound', true)

  // Light or dark. 'system' follows the device until the visitor uses the switch.
  const [theme, setTheme] = useLocalStorage<'system' | 'light' | 'dark'>('fatbear.theme', 'system')
  useEffect(() => {
    if (theme === 'system') document.documentElement.removeAttribute('data-theme')
    else document.documentElement.setAttribute('data-theme', theme)
  }, [theme])
  const isDark = theme === 'dark' || (theme === 'system' && typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches)
  // The highest growth stage reached so far. Hats unlock by stage and stay unlocked.
  const [bestStage, setBestStage] = useLocalStorage('fatbear.bestStage', 0)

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
      if (soundOn) playEat(golden)
      return gained
    },
    [setSnackLb, soundOn],
  )

  // Reaching a new stage unlocks its hat, and the bear puts it on straight away.
  const stageIndex = stageFor(weightLb).index
  useEffect(() => {
    if (stageIndex > bestStage) {
      setBestStage(stageIndex)
      setHat(HAT_ORDER[stageIndex].id)
    }
  }, [stageIndex, bestStage, setBestStage, setHat])

  // A hat saved from before it was locked is not worn until it is earned.
  const hatStage = HAT_ORDER.findIndex((option) => option.id === hat)
  const wornHat: HatId = hatStage > bestStage ? 'none' : hat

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
      <header className="topbar">
        <img className="topbar-logo" src="/logo.png" alt="" />
        <div className="topbar-title">
          <h1>Fat Bear Simulator</h1>
          <p>Game dashboard</p>
        </div>
        <button
          type="button"
          className="theme"
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => setTheme(isDark ? 'light' : 'dark')}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {isDark ? (
              <>
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </>
            ) : (
              <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
            )}
          </svg>
        </button>
        <a className="topbar-link" href="https://www.roblox.com/games/102293294473654/Fat-Bear-Simulator" target="_blank" rel="noreferrer">
          Play on Roblox
        </a>
      </header>

      <Hero
        weightLb={weightLb}
        feedCount={feedCount}
        hat={wornHat}
        soundOn={soundOn}
        onFeed={() => setFeedCount((count) => count + 1)}
        onEat={handleEat}
        onPoke={(kind) => soundOn && playPoke(kind)}
        onToggleSound={() => setSoundOn(!soundOn)}
      />

      <Wardrobe hat={wornHat} bestStage={bestStage} onChange={setHat} />

      <Tabs tab={tab} onChange={setTab} />

      {tab === 'live' && (
        <>
          <LiveStats stats={stats} status={statsStatus} />
          <Players stats={stats} history={playerHistory} session={playerSamples} servers={servers} />
          <Today totals={totals} />
          <FunStats totals={totals} status={totalsStatus} />
          <Insights totals={totals} />
          <MayorElection election={election} status={electionStatus} />
          <Leaderboards boards={boards} />
        </>
      )}

      {tab === 'store' && (
        <>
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
        </>
      )}

      {tab === 'sales' && (
        <Sales data={sales.data} status={sales.status} items={storeItems} onUnlock={sales.unlock} onLock={sales.lock} />
      )}
    </main>
  )
}
