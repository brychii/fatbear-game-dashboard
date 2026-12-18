import { bigNumber } from '../format'
import { useNow } from '../hooks/useNow'
import { BLUE_WHALE_LB, SALMON_PER_BEAR_DAY, insights } from '../insights'
import type { GameTotals } from '../types'

interface Props {
  totals: GameTotals | null
}

// One decimal for small numbers, whole numbers with commas for big ones.
const tidy = (value: number | null) =>
  value === null ? '–' : value < 100 ? value.toFixed(1) : bigNumber(value)

// Stats worked out from the raw counters: averages, pace, and two
// real-world comparisons that give the big totals some scale.
export function Insights({ totals }: Props) {
  const now = useNow(60_000)
  if (!totals) return null
  const facts = insights(totals, now)

  const cards = [
    { value: `${tidy(facts.averageFishLb)} LB`, label: 'Average fish eaten', note: 'total LB ÷ fish eaten' },
    { value: tidy(facts.coinsPerFishSold), label: 'Coins per fish sold', note: 'coins earned ÷ fish sold' },
    { value: tidy(facts.fishPerHour), label: 'Fish eaten per hour', note: 'average since counting began' },
    { value: tidy(facts.fishPerLevelUp), label: 'Fish per level-up', note: 'fish eaten ÷ level-ups' },
    {
      value: tidy(facts.blueWhales),
      label: 'Blue whales of weight gained',
      note: `at about ${BLUE_WHALE_LB.toLocaleString()} LB each`,
    },
    {
      value: `${tidy(facts.bearDays)} days`,
      label: 'For one real bear to eat that many fish',
      note: `at around ${SALMON_PER_BEAR_DAY} salmon a day`,
    },
  ]

  return (
    <section className="insights" aria-label="By the numbers">
      <div className="fun-head">
        <h2>By the numbers</h2>
        {facts.busiest && (
          <span className="source">
            Busiest day: {new Date(`${facts.busiest.date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })} with{' '}
            {facts.busiest.totals.fishEaten.toLocaleString()} fish
          </span>
        )}
      </div>
      <div className="insight-grid">
        {cards.map((card) => (
          <div key={card.label} className="insight">
            <span className="insight-value">{card.value}</span>
            <span className="insight-label">{card.label}</span>
            <span className="insight-note">{card.note}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
