import { useCountUp } from '../hooks/useCountUp'
import type { HatId } from '../types'
import { BearScene } from './BearScene'

interface Props {
  weightLb: number
  feedCount: number
  hat: HatId
  onFeed: () => void
}

// The banner at the top: the 3D scene with the title and the bear's weight on top of it.
export function Hero({ weightLb, feedCount, hat, onFeed }: Props) {
  const shownWeight = useCountUp(weightLb)

  return (
    <header className="hero">
      <BearScene weightLb={weightLb} feedCount={feedCount} hat={hat} />
      <div className="hero-text">
        <img className="hero-logo" src="/logo.png" alt="Fat Bear Simulator" />
        <div>
          <h1>
            Game <span>Dashboard</span>
          </h1>
          <p>Add store items to the estimate to feed the bear.</p>
        </div>
      </div>
      <button type="button" className="feed" onClick={onFeed}>
        Throw a salmon
      </button>
      <div className="weight-badge" aria-live="polite">
        <span className="weight-label">Bear weight</span>
        <span className="weight-value">{shownWeight.toLocaleString()} LB</span>
      </div>
    </header>
  )
}
