import { STAGE_NAMES } from '../three/growth'
import { HAT_ORDER } from '../three/hats'
import type { HatId } from '../types'

interface Props {
  hat: HatId
  bestStage: number // the highest growth stage the bear has reached (0 = Cub)
  onChange: (hat: HatId) => void
}

// Lets you dress the bear in hats from the game. A new hat unlocks at each
// growth stage; locked ones show a padlock and the stage that opens them.
export function Wardrobe({ hat, bestStage, onChange }: Props) {
  return (
    <section className="wardrobe">
      <h2>Wardrobe</h2>
      <div className="hats" role="radiogroup" aria-label="Bear hat">
        <button type="button" role="radio" aria-checked={hat === 'none'} className={hat === 'none' ? 'hat chosen' : 'hat'} onClick={() => onChange('none')}>
          No hat
        </button>
        {HAT_ORDER.map((option, stage) => {
          const locked = stage > bestStage
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={hat === option.id}
              disabled={locked}
              className={locked ? 'hat locked' : hat === option.id ? 'hat chosen' : 'hat'}
              aria-label={locked ? `${option.label}, unlocks at ${STAGE_NAMES[stage]}` : undefined}
              onClick={() => onChange(option.id)}
            >
              {locked && (
                <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                  <rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" />
                  <path d="M8.5 10V7.5a3.5 3.5 0 0 1 7 0V10" fill="none" stroke="currentColor" strokeWidth="2.4" />
                </svg>
              )}
              {option.label}
              {locked && <span className="hat-stage">{STAGE_NAMES[stage]}</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
