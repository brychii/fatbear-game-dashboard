import { MAYORS, nextResultTime } from '../data/mayors'
import { useMayorPortraits } from '../hooks/useMayorPortraits'
import { useNow } from '../hooks/useNow'
import type { Election, LoadStatus } from '../types'

interface Props {
  election: Election | null
  status: LoadStatus
}

// "2d 4h 13m 09s" until a moment in the future.
function countdown(secondsLeft: number) {
  if (secondsLeft <= 0) return 'Counting the votes…'
  const days = Math.floor(secondsLeft / 86400)
  const hours = Math.floor((secondsLeft % 86400) / 3600)
  const minutes = Math.floor((secondsLeft % 3600) / 60)
  const seconds = secondsLeft % 60
  const clock = `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s`
  return days > 0 ? `${days}d ${clock}` : clock
}

// The game's weekly mayor election: who is in office, this week's three
// candidates with their live share of the vote, and past winners.
export function MayorElection({ election, status }: Props) {
  const now = useNow()
  const portraits = useMayorPortraits()
  const deadline = election?.deadline ?? nextResultTime(now)
  const inOffice = election?.mayor ? MAYORS[election.mayor] : null

  // Without live data the panel still shows the full cast and the countdown.
  const ballot = election
    ? election.candidates
    : Object.keys(MAYORS).map((id) => ({ id, votes: 0, share: 0 }))
  const topShare = election ? Math.max(...election.candidates.map((candidate) => candidate.share)) : 0

  return (
    <section className="mayor" aria-label="Mayor election">
      <div className="mayor-head">
        <h2>Mayor Election</h2>
        <span className={`source is-${status}`}>
          {status === 'live' && `Live votes from the game: ${election?.totalVotes.toLocaleString()} cast`}
          {status === 'loading' && 'Checking the ballot box…'}
          {status === 'offline' && 'Live votes not connected: showing the cast'}
        </span>
        <span className="mayor-clock">
          <span>Next mayor in</span>
          <strong>{countdown(deadline - now)}</strong>
        </span>
      </div>

      {election && (
        <p className="mayor-office">
          {inOffice ? (
            <>
              In office: <strong style={{ color: inOffice.color }}>{inOffice.name}</strong>, term {election.term}
            </>
          ) : (
            <>The office is empty. This is the first election.</>
          )}
        </p>
      )}

      <ul className="candidates">
        {ballot.map((candidate) => {
          const info = MAYORS[candidate.id]
          if (!info) return null
          const leading = election !== null && election.totalVotes > 0 && candidate.share === topShare
          return (
            <li key={candidate.id} className={leading ? 'candidate leading' : 'candidate'} style={{ '--campaign': info.color } as React.CSSProperties}>
              <div className="candidate-face">
                {portraits[candidate.id] && <img src={portraits[candidate.id]} alt="" />}
              </div>
              <div className="candidate-top">
                <strong>{info.name}</strong>
                {leading && <span className="lead-tag">Leading</span>}
                {candidate.id === election?.mayor && <span className="office-tag">Mayor</span>}
              </div>
              <span className="candidate-theme">{info.theme}: “{info.slogan}”</span>
              {election && (
                <div className="vote-row">
                  <div className="vote-track">
                    <div className="vote-fill" style={{ width: `${candidate.share * 100}%` }} />
                  </div>
                  <span className="vote-share">{Math.round(candidate.share * 100)}%</span>
                </div>
              )}
              <ul className="perks">
                {info.perks.map((perk) => (
                  <li key={perk}>{perk}</li>
                ))}
                <li>Event: {info.event}</li>
              </ul>
              {election && <span className="vote-count">{candidate.votes.toLocaleString()} votes</span>}
            </li>
          )
        })}
      </ul>

      {election && election.history.length > 0 && (
        <p className="mayor-history">
          Past winners:{' '}
          {[...election.history].reverse().slice(0, 5).map((result, index) => (
            <span key={result.week}>
              {index > 0 && ' · '}
              {MAYORS[result.mayor]?.name ?? result.mayor} ({Math.round(result.share * 100)}%)
            </span>
          ))}
        </p>
      )}
    </section>
  )
}
