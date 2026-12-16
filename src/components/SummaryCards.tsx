import type { StoreItem } from '../types'

interface Props {
  items: StoreItem[]
}

// Shows headline numbers for whatever items are currently visible.
export function SummaryCards({ items }: Props) {
  const passes = items.filter((item) => item.kind === 'pass').length
  const products = items.length - passes
  const total = items.reduce((sum, item) => sum + item.price, 0)
  const average = items.length > 0 ? Math.round(total / items.length) : 0

  return (
    <section className="cards">
      <Card label="Items shown" value={items.length} />
      <Card label="Game passes" value={passes} />
      <Card label="Developer products" value={products} />
      <Card label="Average price" value={`${average} R$`} />
    </section>
  )
}

function Card({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card">
      <span className="card-value">{value}</span>
      <span className="card-label">{label}</span>
    </div>
  )
}
