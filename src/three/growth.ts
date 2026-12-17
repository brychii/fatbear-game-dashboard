// The game's real growth table: at each weight (LB) the bear has an overall
// size (`scale`) and a width multiplier (`fat`). The numbers are taken from the
// game's BearRig.
const STAGES = [
  { name: 'Cub', lb: 0, scale: 1, fat: 1 },
  { name: 'Snacker', lb: 25, scale: 1.08, fat: 1.06 },
  { name: 'Chunky', lb: 100, scale: 1.18, fat: 1.14 },
  { name: 'Hefty', lb: 500, scale: 1.32, fat: 1.25 },
  { name: 'Heavyweight', lb: 2500, scale: 1.5, fat: 1.39 },
  { name: 'Giant', lb: 10_000, scale: 1.72, fat: 1.52 },
  { name: 'Legend', lb: 100_000, scale: 2.03, fat: 1.69 },
  { name: 'Fat Bear King', lb: 1_000_000, scale: 2.45, fat: 1.85 },
]

export const STAGE_NAMES = STAGES.map((stage) => stage.name)

// Which named stage a weight is in, and how far along it is to the next one.
// The stage names are this dashboard's own labels for the game's size steps.
export function stageFor(weightLb: number) {
  let index = 0
  while (index < STAGES.length - 1 && weightLb >= STAGES[index + 1].lb) index++
  const next = STAGES[index + 1] ?? null
  const progress = next ? (weightLb - STAGES[index].lb) / (next.lb - STAGES[index].lb) : 1
  return { index, name: STAGES[index].name, next, progress }
}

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
