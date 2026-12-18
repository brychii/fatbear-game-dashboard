import { useRef } from 'react'
import { bigNumber } from '../format'
import { useCountUp } from '../hooks/useCountUp'
import type { GameTotals, LoadStatus } from '../types'

interface Props {
  totals: GameTotals | null
  status: LoadStatus
}

const TILES: { key: keyof GameTotals['totals']; label: string }[] = [
  { key: 'fishEaten', label: 'Fish eaten' },
  { key: 'lb', label: 'LB gained' },
  { key: 'coins', label: 'Coins earned' },
  { key: 'fishSold', label: 'Fish sold' },
  { key: 'boxes', label: 'Bear Boxes opened' },
  { key: 'bossHelps', label: 'Boss fights joined' },
  { key: 'trades', label: 'Trades made' },
  { key: 'levelUps', label: 'Level-ups' },
]

// One number. The first value counts up quickly; after that each refresh is
// spread over the minute until the next one, so the number keeps ticking.
function Tile({ value, label }: { value: number | null; label: string }) {
  const first = useRef<number | null>(null)
  if (value !== null && first.current === null) first.current = value
  const shown = useCountUp(value ?? 0, value === first.current ? 1400 : 58_000)

  return (
    <div className="fun-tile">
      <span className="fun-value">{value === null ? '–' : bigNumber(shown)}</span>
      <span className="fun-label">{label}</span>
    </div>
  )
}

// Running totals across every server of the game: fish eaten, weight gained, coins earned and more.
export function FunStats({ totals, status }: Props) {
  const since = totals?.since ? new Date(totals.since * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : null

  return (
    <section className="fun" aria-label="Game-wide totals">
      <div className="fun-head">
        <h2>All-time totals</h2>
        <span className={`source is-${totals ? 'live' : status}`}>
          {totals && `Counting since ${since}`}
          {!totals && status === 'loading' && 'Loading…'}
          {!totals && status === 'offline' && 'Starts with the next game update'}
        </span>
      </div>
      <div className="fun-grid">
        {TILES.map((tile) => (
          <Tile key={tile.key} value={totals ? totals.totals[tile.key] : null} label={tile.label} />
        ))}
      </div>
    </section>
  )
}
