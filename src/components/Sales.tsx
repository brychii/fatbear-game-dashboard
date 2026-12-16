import { useState } from 'react'
import type { Sale, SalesData, SalesStatus, StoreItem } from '../types'

interface Props {
  data: SalesData | null
  status: SalesStatus
  items: StoreItem[]
  onUnlock: (password: string) => void
  onLock: () => void
}

// Roblox keeps 30% of every sale; the developer receives the rest.
const ROBLOX_FEE_PERCENT = 30

// Robux taken by one sale line. Developer products record what was paid;
// game passes record only the count, so those use the current price.
function robuxOf(sale: Sale, item: StoreItem | undefined) {
  return sale.robux > 0 ? sale.robux : sale.count * (item?.price ?? 0)
}

// The password form shown while the tab is locked.
function Lock({ status, onUnlock }: { status: SalesStatus; onUnlock: (password: string) => void }) {
  const [typed, setTyped] = useState('')

  return (
    <form
      className="lock"
      onSubmit={(event) => {
        event.preventDefault() // stay on the page instead of reloading it
        if (typed) onUnlock(typed)
      }}
    >
      <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true">
        <rect x="4" y="10" width="16" height="11" rx="3" fill="#ffd23c" stroke="#1f2a44" strokeWidth="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#1f2a44" strokeWidth="2" />
      </svg>
      <label>
        Password
        <input
          type="password"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoComplete="current-password"
          aria-invalid={status === 'wrong'}
        />
      </label>
      <button type="submit" className="add" disabled={status === 'loading'}>
        {status === 'loading' ? 'Checking…' : 'Unlock'}
      </button>
      {status === 'wrong' && <p className="lock-error">That password isn't right.</p>}
      {status === 'offline' && <p className="lock-error">Sales can't be reached right now.</p>}
    </form>
  )
}

// Real sales recorded by the game: totals, the last seven days, and each item
// ranked by Robux. Private, so it stays behind a password.
export function Sales({ data, status, items, onUnlock, onLock }: Props) {
  if (!data) {
    return (
      <section className="sales">
        <Lock status={status} onUnlock={onUnlock} />
      </section>
    )
  }
  const totals = data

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
  const since = totals.since ? new Date(totals.since * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'launch'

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
          {rows.length === 0 && <p className="hint">Nothing sold since the game started counting.</p>}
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
      <button type="button" className="relock" onClick={onLock}>
        Lock
      </button>
    </section>
  )
}
