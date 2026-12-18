import { averageOf, peakOf } from '../chart'
import type { GameServer, GameStats, PlayerHistory, Sample } from '../types'
import { LineChart } from './LineChart'

interface Props {
  stats: GameStats | null
  history: PlayerHistory | null // recorded by the game; null until it has some
  session: Sample[] // readings taken since this page was opened
  servers: GameServer[] | null
}

const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })

// At most `count` rows spread evenly across the list, always including the newest.
function spread<T>(list: T[], count: number) {
  if (list.length <= count) return list
  const step = (list.length - 1) / (count - 1)
  return Array.from({ length: count }, (_, index) => list[Math.round(index * step)])
}

// Players online over time, and the servers they are on.
export function Players({ stats, history, session, servers }: Props) {
  // Use the game's own recordings when there are some; until then, draw what
  // this page has seen since it was opened.
  const recorded = history !== null && history.points.length >= 2
  const points: Sample[] = recorded ? history.points.map((point) => ({ t: point.t, value: point.players })) : session
  const title = recorded ? 'Players online, last 24 hours' : 'Players online since you opened this page'
  const days = history?.days.filter((day) => day.peak !== null) ?? []
  const topDay = Math.max(1, ...days.map((day) => day.peak ?? 0))
  const serverCount = servers?.length ?? null

  return (
    <section className="players" aria-label="Players and servers">
      <div className="fun-head">
        <h2>Players</h2>
        <span className={recorded ? 'source is-live' : 'source'}>
          {recorded ? 'Recorded by the game every 10 minutes' : 'History starts with the next game update'}
        </span>
      </div>

      <div className="players-layout">
        <div className="panel">
          <dl className="figures">
            <div>
              <dt>Online now</dt>
              <dd>{stats ? stats.playing.toLocaleString() : '–'}</dd>
            </div>
            <div>
              <dt>{recorded ? 'Peak, 24 hours' : 'Peak this visit'}</dt>
              <dd>{points.length ? peakOf(points).toLocaleString() : '–'}</dd>
            </div>
            <div>
              <dt>{recorded ? 'Average, 24 hours' : 'Average this visit'}</dt>
              <dd>{points.length ? averageOf(points).toFixed(1) : '–'}</dd>
            </div>
            <div>
              <dt>Servers running</dt>
              <dd>{serverCount ?? '–'}</dd>
            </div>
          </dl>

          <h3>{title}</h3>
          {points.length >= 2 ? (
            <>
              <LineChart
                points={points}
                unit="players"
                title={title}
                detail={recorded ? (index) => `${history.points[index].servers} servers` : undefined}
              />
              <details className="table-view">
                <summary>View as table</summary>
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Time</th>
                      <th scope="col">Players</th>
                    </tr>
                  </thead>
                  <tbody>
                    {spread(points, 24).map((point) => (
                      <tr key={point.t}>
                        <td>{new Date(point.t * 1000).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</td>
                        <td>{point.value.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          ) : (
            <p className="chart-empty">Collecting readings. The line starts after the next refresh, about 30 seconds.</p>
          )}
        </div>

        <div className="players-side">
          <div className="panel">
            <h3>Servers</h3>
            {servers === null && <p className="hint">Checking Roblox for running servers…</p>}
            {servers !== null && servers.length === 0 && <p className="hint">No public servers are running right now.</p>}
            {servers !== null && servers.length > 0 && (
              <table className="servers">
                <thead>
                  <tr>
                    <th scope="col">Server</th>
                    <th scope="col">Players</th>
                    <th scope="col" className="num">FPS</th>
                    <th scope="col" className="num">Ping</th>
                  </tr>
                </thead>
                <tbody>
                  {servers.slice(0, 8).map((server, index) => (
                    <tr key={server.id}>
                      <td>{index + 1}</td>
                      <td>
                        <div className="server-fill">
                          <div className="meter" role="img" aria-label={`${server.playing} of ${server.maxPlayers} players`}>
                            <div style={{ width: `${server.maxPlayers ? (server.playing / server.maxPlayers) * 100 : 0}%` }} />
                          </div>
                          <span>
                            {server.playing}/{server.maxPlayers}
                          </span>
                        </div>
                      </td>
                      <td className="num">{Math.round(server.fps)}</td>
                      <td className="num">{Math.round(server.ping)} ms</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {servers !== null && servers.length > 8 && <p className="hint">And {servers.length - 8} more.</p>}
          </div>

          {days.length > 0 && (
            <div className="panel">
              <h3>Peak players by day</h3>
              <div className="day-chart" style={{ gridTemplateColumns: `repeat(${days.length}, 1fr)` }}>
                {days.map((day, index) => (
                  <div
                    key={day.date}
                    className={index === days.length - 1 ? 'day is-today' : 'day'}
                    title={`Peak ${day.peak}, average ${day.average}`}
                  >
                    <span className="day-value">{day.peak}</span>
                    <div className="day-bar" style={{ height: `${((day.peak ?? 0) / topDay) * 100}%` }} />
                    <span className="day-label">{index === days.length - 1 ? 'Today' : weekday(day.date)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
