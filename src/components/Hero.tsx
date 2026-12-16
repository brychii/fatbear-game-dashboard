import { useCallback, useState } from 'react'
import { useCountUp } from '../hooks/useCountUp'
import { stageFor } from '../three/growth'
import type { HatId } from '../types'
import { BearScene } from './BearScene'

interface Props {
  weightLb: number
  feedCount: number
  hat: HatId
  soundOn: boolean
  onFeed: () => void
  onEat: (golden: boolean) => number // returns the weight gained, to show on screen
  onToggleSound: () => void
}

interface Popup {
  id: number
  text: string
  golden: boolean
  left: number // position across the banner, in percent
}

// The banner at the top: the 3D scene with the title, controls and the bear's weight on top of it.
export function Hero({ weightLb, feedCount, hat, soundOn, onFeed, onEat, onToggleSound }: Props) {
  const shownWeight = useCountUp(weightLb)
  const stage = stageFor(weightLb)

  // Short "+5 LB" labels that float up each time the bear eats.
  const [popups, setPopups] = useState<Popup[]>([])
  const handleEat = useCallback(
    (golden: boolean) => {
      const gained = onEat(golden)
      const popup = { id: Date.now() + Math.random(), text: `+${gained} LB`, golden, left: 44 + Math.random() * 16 }
      setPopups((current) => [...current, popup])
    },
    [onEat],
  )

  return (
    <header className="hero">
      <BearScene weightLb={weightLb} feedCount={feedCount} hat={hat} onEat={handleEat} />
      <div className="hero-text">
        <img className="hero-logo" src="/logo.png" alt="Fat Bear Simulator" />
        <div>
          <h1>
            Game <span>Dashboard</span>
          </h1>
          <p>Click a leaping salmon to feed the bear. Gold ones are worth more.</p>
        </div>
      </div>

      {popups.map((popup) => (
        <span
          key={popup.id}
          className={popup.golden ? 'popup golden' : 'popup'}
          style={{ left: `${popup.left}%` }}
          // Each label removes itself when its float-up animation finishes.
          onAnimationEnd={() => setPopups((current) => current.filter((other) => other.id !== popup.id))}
        >
          {popup.text}
        </span>
      ))}

      <div className="hero-actions">
        <button type="button" className="feed" onClick={onFeed}>
          Throw a salmon
        </button>
        <button type="button" className="sound" aria-pressed={soundOn} onClick={onToggleSound}>
          {soundOn ? 'Sound on' : 'Sound off'}
        </button>
      </div>

      <div className="weight-badge" aria-live="polite">
        <span className="weight-label">{stage.name}</span>
        <span className="weight-value">{shownWeight.toLocaleString()} LB</span>
        <span className="stage-track" aria-hidden="true">
          <span className="stage-fill" style={{ width: `${Math.round(stage.progress * 100)}%` }} />
        </span>
        <span className="stage-next">
          {stage.next ? `Next: ${stage.next.name} at ${stage.next.lb.toLocaleString()} LB` : 'Biggest size reached'}
        </span>
      </div>
    </header>
  )
}
