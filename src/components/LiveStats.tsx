import { useCountUp } from '../hooks/useCountUp'
import type { GameStats, LoadStatus } from '../types'

interface Props {
  stats: GameStats | null
  status: LoadStatus
}

const MILESTONES = [10_000, 15_000, 25_000, 50_000, 100_000, 250_000, 500_000, 1_000_000]

// Live numbers for the game from Roblox, refreshed every 30 seconds,
// plus progress towards the next visit milestone.
export function LiveStats({ stats, status }: Props) {
  const visits = useCountUp(stats?.visits ?? 0, 1200)

  if (!stats) {
    return (
      <section className="live">
        <p className="live-message">
          {status === 'loading' ? 'Loading live numbers from Roblox…' : 'Live numbers are unavailable right now.'}
        </p>
      </section>
    )
  }

  const totalVotes = stats.upVotes + stats.downVotes
  const likePercent = totalVotes > 0 ? Math.round((stats.upVotes / totalVotes) * 100) : 0
  const next = MILESTONES.find((milestone) => milestone > stats.visits) ?? stats.visits
  const previous = [...MILESTONES].reverse().find((milestone) => milestone <= stats.visits) ?? 0
  const progress = next > previous ? ((stats.visits - previous) / (next - previous)) * 100 : 100

  return (
    <section className="live" aria-label="Live game numbers">
      <div className="live-stat">
        <span className="live-value">
          <span className={status === 'live' ? 'dot on' : 'dot'} aria-hidden="true" />
          {stats.playing.toLocaleString()}
        </span>
        <span className="live-label">Playing now</span>
      </div>
      <div className="live-stat">
        <span className="live-value">{visits.toLocaleString()}</span>
        <span className="live-label">Visits</span>
      </div>
      <div className="live-stat">
        <span className="live-value">{stats.favorites.toLocaleString()}</span>
        <span className="live-label">Favorites</span>
      </div>
      <div className="live-stat">
        <span className="live-value">{likePercent}%</span>
        <span className="live-label">
          Like rating ({stats.upVotes} up, {stats.downVotes} down)
        </span>
      </div>
      <div className="milestone">
        <div className="milestone-text">
          <span>Next milestone: {next.toLocaleString()} visits</span>
          <span>{(next - stats.visits).toLocaleString()} to go</span>
        </div>
        <div className="milestone-track">
          <div className="milestone-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>
    </section>
  )
}
