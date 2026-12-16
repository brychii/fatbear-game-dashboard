// The game's real growth table: at each weight (LB) the bear has an overall
// size (`scale`) and a width multiplier (`fat`). Taken from the game's BearRig.
const STAGES = [
  { lb: 0, scale: 1, fat: 1 },
  { lb: 25, scale: 1.08, fat: 1.06 },
  { lb: 100, scale: 1.18, fat: 1.14 },
  { lb: 500, scale: 1.32, fat: 1.25 },
  { lb: 2500, scale: 1.5, fat: 1.39 },
  { lb: 10_000, scale: 1.72, fat: 1.52 },
  { lb: 100_000, scale: 2.03, fat: 1.69 },
  { lb: 1_000_000, scale: 2.45, fat: 1.85 },
]

// Find the two stages the weight sits between and blend them.
export function growthFor(weightLb: number) {
  const last = STAGES[STAGES.length - 1]
  if (weightLb >= last.lb) return { scale: last.scale, fat: last.fat }

  for (let i = 1; i < STAGES.length; i++) {
    const low = STAGES[i - 1]
    const high = STAGES[i]
    if (weightLb <= high.lb) {
      const t = (weightLb - low.lb) / (high.lb - low.lb)
      return {
        scale: low.scale + (high.scale - low.scale) * t,
        fat: low.fat + (high.fat - low.fat) * t,
      }
    }
  }
  return { scale: 1, fat: 1 }
}
