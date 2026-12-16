import { bigNumber } from '../format'
import type { Board } from '../types'

interface Props {
  boards: Board[]
}

// 83.456 -> "1:23.456", the way the game shows an obby time.
function raceTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${(seconds - minutes * 60).toFixed(3).padStart(6, '0')}`
}

// The game's lobby leaderboards: the top ten bears on each board.
export function Leaderboards({ boards }: Props) {
  const filled = boards.filter((board) => board.entries.length > 0)
  if (filled.length === 0) return null

  return (
    <section className="boards" aria-label="Leaderboards">
      {filled.map((board) => (
        <div key={board.id} className="board">
          <h2>{board.title}</h2>
          <ol>
            {board.entries.map((entry) => (
              <li key={entry.rank} className={entry.rank <= 3 ? `place-${entry.rank}` : undefined}>
                <span className="rank">{entry.rank}</span>
                {entry.avatar ? <img src={entry.avatar} alt="" loading="lazy" /> : <span className="no-avatar" />}
                <span className="bear-name" title={entry.username ? `@${entry.username}` : undefined}>
                  {entry.name}
                </span>
                <span className="score">{board.unit === 'lb' ? `${bigNumber(entry.value)} LB` : raceTime(entry.value)}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}
