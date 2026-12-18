// Small pure helpers for the charts.

// Round axis steps: 1, 2 or 5 times a power of ten.
export function niceStep(max: number, targetTicks = 4) {
  if (max <= 0) return 1
  const rough = max / targetTicks
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((candidate) => candidate >= rough) ?? 10 * power
  return Math.max(1, step) // player counts are whole numbers
}

// Tick values from 0 up to the first round number at or above `max`.
export function niceTicks(max: number, targetTicks = 4) {
  const step = niceStep(max, targetTicks)
  const top = Math.max(step, Math.ceil(max / step) * step)
  const ticks: number[] = []
  for (let value = 0; value <= top; value += step) ticks.push(value)
  return ticks
}

// Index of the point whose time is closest to `t`. Points are in time order.
export function nearestIndex(points: { t: number }[], t: number) {
  let best = 0
  for (let index = 1; index < points.length; index++) {
    if (Math.abs(points[index].t - t) < Math.abs(points[best].t - t)) best = index
  }
  return best
}

// Evenly spaced times for the bottom axis, on round hours or minutes.
export function timeTicks(start: number, end: number, wanted = 6) {
  const span = end - start
  const steps = [15, 30, 60, 300, 600, 900, 1800, 3600, 7200, 10800, 21600, 43200, 86400]
  const step = steps.find((candidate) => span / candidate <= wanted) ?? 86400
  const ticks: number[] = []
  for (let t = Math.ceil(start / step) * step; t <= end; t += step) ticks.push(t)
  return ticks
}

export function peakOf(points: { value: number }[]) {
  return points.reduce((top, point) => Math.max(top, point.value), 0)
}

export function averageOf(points: { value: number }[]) {
  return points.length ? points.reduce((sum, point) => sum + point.value, 0) / points.length : 0
}
