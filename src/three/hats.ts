import type { HatId } from '../types'

// The hats the bear can wear, in the order they unlock: one new hat for each
// growth stage the bear reaches, from the Straw Hat as a cub to the Gold
// Crown at the biggest size. Each model file in /public/models is stored the
// way the game stores it: positioned relative to the centre of the bear's head.
export const HAT_ORDER: { id: Exclude<HatId, 'none'>; label: string }[] = [
  { id: 'StrawHat', label: 'Straw Hat' },
  { id: 'PartyHat', label: 'Party Hat' },
  { id: 'ChefHat', label: 'Chef Hat' },
  { id: 'PropellerBeanie', label: 'Propeller Hat' },
  { id: 'FrogHat', label: 'Frog Hat' },
  { id: 'Sunglasses', label: 'Sunglasses' },
  { id: 'TopHat', label: 'Top Hat' },
  { id: 'GoldCrown', label: 'Gold Crown' },
]
