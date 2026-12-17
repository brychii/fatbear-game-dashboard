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
  onPoke: (kind: 'pet' | 'splash' | 'catch') => void // a click on the bear, the water or a fish
  onToggleSound: () => void
}

interface Popup {
  id: number
  text: string
  golden: boolean
  left: number // position across the banner, in percent
}

// The banner at the top: the 3D scene with the title, controls and the bear's weight on top of it.
export function Hero({ weightLb, feedCount, hat, soundOn, onFeed, onEat, onPoke, onToggleSound }: Props) {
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
      <BearScene weightLb={weightLb} feedCount={feedCount} hat={hat} onEat={handleEat} onPoke={onPoke} />
      <div className="hero-text">
        <img className="hero-logo" src="/logo.png" alt="Fat Bear Simulator" />
        <h1>
          Game <span>Dashboard</span>
        </h1>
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
        <button type="button" className="sound" aria-pressed={soundOn} aria-label={soundOn ? 'Sound on' : 'Sound off'} onClick={onToggleSound}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
            {soundOn ? (
              <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            ) : (
              <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            )}
          </svg>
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
