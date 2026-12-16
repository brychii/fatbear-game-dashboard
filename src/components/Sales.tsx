import type { GameTotals, LoadStatus, Sale, StoreItem } from '../types'

interface Props {
  totals: GameTotals | null
  status: LoadStatus
  items: StoreItem[]
}

// Roblox keeps 30% of every sale; the developer receives the rest.
const ROBLOX_FEE_PERCENT = 30

// Robux taken by one sale line. Developer products record what was paid;
// game passes record only the count, so those use the current price.
function robuxOf(sale: Sale, item: StoreItem | undefined) {
  return sale.robux > 0 ? sale.robux : sale.count * (item?.price ?? 0)
}

// Real sales recorded by the game: totals, the last seven days, and each item ranked by Robux.
export function Sales({ totals, status, items }: Props) {
  if (!totals) {
    return (
      <section className="sales">
        <div className="empty">
          {status === 'loading' ? 'Loading sales…' : 'No sales recorded yet. Counting starts with the next game update.'}
        </div>
      </section>
    )
  }

  const byId = new Map(items.map((item) => [item.robloxId, item]))
  const rows = totals.sales
    .map((sale) => {
      const item = byId.get(sale.robloxId)
      return { sale, item, robux: robuxOf(sale, item) }
    })
    .filter((row) => row.sale.count > 0)
    .sort((a, b) => b.robux - a.robux)

  const gross = rows.reduce((sum, row) => sum + row.robux, 0)
  const units = rows.reduce((sum, row) => sum + row.sale.count, 0)
  const earned = Math.round(gross * (1 - ROBLOX_FEE_PERCENT / 100))
  const top = Math.max(1, ...rows.map((row) => row.robux))

  const days = totals.days.map((day) => ({
    date: day.date,
    robux: day.sales.reduce((sum, sale) => sum + robuxOf(sale, byId.get(sale.robloxId)), 0),
  }))
  const bestDay = Math.max(1, ...days.map((day) => day.robux))
  const since = totals.since ? new Date(totals.since * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''

  return (
    <section className="sales">
      <div className="cards">
        <div className="card">
          <span className="card-value">{units.toLocaleString()}</span>
          <span className="card-label">Items sold since {since}</span>
        </div>
        <div className="card">
          <span className="card-value">{gross.toLocaleString()} R$</span>
          <span className="card-label">Robux spent by players</span>
        </div>
        <div className="card">
          <span className="card-value">{earned.toLocaleString()} R$</span>
          <span className="card-label">Earned after Roblox's {ROBLOX_FEE_PERCENT}%</span>
        </div>
        <div className="card">
          <span className="card-value">{rows[0]?.item?.name ?? '–'}</span>
          <span className="card-label">Best seller</span>
        </div>
      </div>

      <div className="sales-layout">
        <div className="panel">
          <h2>By item</h2>
          {rows.length === 0 && <p className="hint">Nothing sold yet.</p>}
          <ul className="sales-rows">
            {rows.map(({ sale, item, robux }) => (
              <li key={sale.robloxId}>
                <img src={item && item.id !== 'unknown' ? `/icons/${item.id}.png` : '/logo.png'} alt="" />
                <div className="sales-main">
                  <div className="sales-name">
                    <strong>{item?.name ?? 'Other item'}</strong>
                    <span>{sale.count.toLocaleString()} sold</span>
                  </div>
                  <div className="bar-track">
                    <div className="bar" style={{ width: `${(robux / top) * 100}%` }} />
                  </div>
                </div>
                <span className="sales-robux">{robux.toLocaleString()} R$</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel">
          <h2>Last 7 days</h2>
          <div className="day-chart">
            {days.map((day) => (
              <div key={day.date} className="day" title={`${day.robux.toLocaleString()} R$`}>
                <span className="day-value">{day.robux > 0 ? day.robux.toLocaleString() : ''}</span>
                <div className="day-bar" style={{ height: `${(day.robux / bestDay) * 100}%` }} />
                <span className="day-label">
                  {new Date(`${day.date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
