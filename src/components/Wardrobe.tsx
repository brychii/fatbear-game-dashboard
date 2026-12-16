import { HATS } from '../three/hats'
import type { HatId } from '../types'

interface Props {
  hat: HatId
  onChange: (hat: HatId) => void
}

// Lets you dress the bear in hats from the game.
export function Wardrobe({ hat, onChange }: Props) {
  const options: { id: HatId; label: string }[] = [
    { id: 'none', label: 'No hat' },
    ...Object.entries(HATS).map(([id, spec]) => ({ id: id as HatId, label: spec.label })),
  ]

  return (
    <section className="wardrobe">
      <h2>Wardrobe</h2>
      <div className="hats" role="radiogroup" aria-label="Bear hat">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={hat === option.id}
            className={hat === option.id ? 'hat chosen' : 'hat'}
            onClick={() => onChange(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  )
}
