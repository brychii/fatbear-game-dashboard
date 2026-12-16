import type { HatId } from '../types'

// The hats the bear can wear. Each model file in /public/models is stored the
// way the game stores it: positioned relative to the centre of the bear's head.
export const HATS: Record<Exclude<HatId, 'none'>, { label: string }> = {
  GoldCrown: { label: 'Gold Crown' },
  PartyHat: { label: 'Party Hat' },
  TopHat: { label: 'Top Hat' },
  StrawHat: { label: 'Straw Hat' },
  ChefHat: { label: 'Chef Hat' },
  PropellerBeanie: { label: 'Propeller Beanie' },
  FrogHat: { label: 'Frog Hat' },
  Sunglasses: { label: 'Sunglasses' },
}
