import { bigNumber } from '../format'
import { useNow } from '../hooks/useNow'
import { secondsUntilReset, shareOfYesterday, todayAndYesterday } from '../insights'
import type { Counters, GameTotals } from '../types'

interface Props {
  totals: GameTotals | null
}

const ROWS: { key: keyof Counters; label: string; color: string }[] = [
  { key: 'fishEaten', label: 'Fish eaten', color: '#ff8fa0' },
  { key: 'lb', label: 'LB gained', color: '#4cc46a' },
  { key: 'coins', label: 'Coins earned', color: '#ffd23c' },
  { key: 'boxes', label: 'Bear Boxes opened', color: '#f29b1d' },
]

const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })

// Today's numbers so far, each measured against all of yesterday, plus the
// last seven days of fish eaten. Days run on UTC, like the game's own clock.
export function Today({ totals }: Props) {
  const now = useNow(30_000)
  if (!totals || totals.days.length === 0) return null

  const { today, yesterday } = todayAndYesterday(totals.days)
  if (!today) return null
  const left = secondsUntilReset(now)
  const peak = Math.max(1, ...totals.days.map((day) => day.totals.fishEaten))

  return (
    <section className="today" aria-label="Today's numbers">
      <div className="fun-head">
        <h2>Today</h2>
        <span className="source is-live">
          Resets in {Math.floor(left / 3600)}h {String(Math.floor((left % 3600) / 60)).padStart(2, '0')}m
        </span>
      </div>

      <div className="today-layout">
        <ul className="today-rows">
          {ROWS.map((row) => {
            const value = today.totals[row.key]
            const before = yesterday?.totals[row.key] ?? 0
            const share = shareOfYesterday(value, before)
            return (
              <li key={row.key} style={{ '--tile': row.color } as React.CSSProperties}>
                <div className="today-top">
                  <span className="today-label">{row.label}</span>
                  <strong>{bigNumber(value)}</strong>
                </div>
                {/* The bar fills as today catches up with yesterday's full-day total. */}
                <div className="today-track" role="img" aria-label={share === null ? 'No yesterday to compare' : `${Math.round(share * 100)}% of yesterday`}>
                  <div className="today-fill" style={{ width: `${(share ?? 0) * 100}%` }} />
                </div>
                <span className="today-compare">
                  {share === null
                    ? 'No numbers for yesterday'
                    : value >= before
                      ? `Passed yesterday's ${bigNumber(before)}`
                      : `${Math.round(share * 100)}% of yesterday's ${bigNumber(before)}`}
                </span>
              </li>
            )
          })}
        </ul>

        <div className="panel week">
          <h2>Fish eaten, last 7 days</h2>
          <div className="day-chart">
            {totals.days.map((day, index) => (
              <div key={day.date} className={index === totals.days.length - 1 ? 'day is-today' : 'day'} title={`${day.totals.fishEaten.toLocaleString()} fish`}>
                <span className="day-value">{day.totals.fishEaten > 0 ? bigNumber(day.totals.fishEaten) : ''}</span>
                <div className="day-bar" style={{ height: `${(day.totals.fishEaten / peak) * 100}%` }} />
                <span className="day-label">{index === totals.days.length - 1 ? 'Today' : weekday(day.date)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
