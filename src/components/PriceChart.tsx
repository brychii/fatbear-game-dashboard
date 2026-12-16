import type { StoreItem } from '../types'

interface Props {
  items: StoreItem[]
}

const TIERS = [
  { label: 'Under 50', min: 0, max: 49 },
  { label: '50 to 149', min: 50, max: 149 },
  { label: '150 to 249', min: 150, max: 249 },
  { label: '250 and up', min: 250, max: Infinity },
]

// A bar chart drawn with plain HTML and CSS: how many items sit in each price tier.
export function PriceChart({ items }: Props) {
  const counts = TIERS.map(
    (tier) => items.filter((item) => item.price >= tier.min && item.price <= tier.max).length,
  )
  const highest = Math.max(1, ...counts)

  return (
    <section className="panel">
      <h2>Items by price tier (Robux)</h2>
      <div className="chart">
        {TIERS.map((tier, index) => (
          <div className="bar-row" key={tier.label}>
            <span className="bar-label">{tier.label}</span>
            <div className="bar-track">
              <div className="bar" style={{ width: `${(counts[index] / highest) * 100}%` }} />
            </div>
            <span className="bar-count">{counts[index]}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
