interface Badge {
  name: string
  how: string
  earned: boolean
}

interface Props {
  badges: Badge[]
  salmonEaten: number
  goldenEaten: number
  onDiet: () => void
}

// Achievements earned by playing with the page. Whether each one is earned
// is worked out in App from saved numbers, so this component only draws them.
export function Badges({ badges, salmonEaten, goldenEaten, onDiet }: Props) {
  const earnedCount = badges.filter((badge) => badge.earned).length

  return (
    <section className="badges">
      <div className="badges-head">
        <h2>
          Badges <span>{earnedCount} of {badges.length}</span>
        </h2>
        <p>
          {salmonEaten.toLocaleString()} salmon eaten, {goldenEaten.toLocaleString()} golden
        </p>
        <button type="button" className="diet" onClick={onDiet}>
          Put the bear on a diet
        </button>
      </div>
      <ul className="badge-list">
        {badges.map((badge) => (
          <li key={badge.name} className={badge.earned ? 'badge earned' : 'badge'}>
            <strong>{badge.name}</strong>
            <span>{badge.how}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
