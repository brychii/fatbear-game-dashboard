import { useRef } from 'react'
import { bigNumber } from '../format'
import { useCountUp } from '../hooks/useCountUp'
import type { GameTotals, LoadStatus } from '../types'

interface Props {
  totals: GameTotals | null
  status: LoadStatus
}

const TILES: { key: keyof GameTotals['totals']; label: string; color: string }[] = [
  { key: 'fishEaten', label: 'Fish eaten', color: '#ff8fa0' },
  { key: 'lb', label: 'LB gained', color: '#4cc46a' },
  { key: 'coins', label: 'Coins earned', color: '#ffd23c' },
  { key: 'fishSold', label: 'Fish sold', color: '#49c2ea' },
  { key: 'boxes', label: 'Bear Boxes opened', color: '#f29b1d' },
  { key: 'bossHelps', label: 'Boss fights joined', color: '#ef6a5b' },
  { key: 'trades', label: 'Trades made', color: '#965ae6' },
  { key: 'levelUps', label: 'Level-ups', color: '#3ca0a0' },
]

// One number. The first value counts up quickly; after that each refresh is
// spread over the minute until the next one, so the number keeps ticking.
function Tile({ value, label, color }: { value: number | null; label: string; color: string }) {
  const first = useRef<number | null>(null)
  if (value !== null && first.current === null) first.current = value
  const shown = useCountUp(value ?? 0, value === first.current ? 1400 : 58_000)

  return (
    <div className="fun-tile" style={{ '--tile': color } as React.CSSProperties}>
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
        <h2>All bears, all servers</h2>
        <span className={`source is-${totals ? 'live' : status}`}>
          {totals && `Counting since ${since}`}
          {!totals && status === 'loading' && 'Loading…'}
          {!totals && status === 'offline' && 'Starts with the next game update'}
        </span>
      </div>
      <div className="fun-grid">
        {TILES.map((tile) => (
          <Tile key={tile.key} value={totals ? totals.totals[tile.key] : null} label={tile.label} color={tile.color} />
        ))}
      </div>
    </section>
  )
}
