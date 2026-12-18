import { useEffect, useRef, useState } from 'react'
import { nearestIndex, niceTicks, timeTicks } from '../chart'
import type { Sample } from '../types'

interface Props {
  points: Sample[]
  unit: string // what the value counts, e.g. "players"
  title: string // read out by screen readers
  detail?: (index: number) => string | null // an extra line for the tooltip
}

const HEIGHT = 220
const PAD = { top: 14, right: 46, bottom: 26, left: 34 }

const clock = (t: number, withMinutes: boolean) =>
  new Date(t * 1000).toLocaleTimeString('en-US', withMinutes ? { hour: 'numeric', minute: '2-digit' } : { hour: 'numeric' })

// A single line over time, drawn as SVG. Hovering (or focusing the chart and
// pressing the arrow keys) moves a crosshair to the nearest reading and shows
// its time and value.
export function LineChart({ points, unit, title, detail }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [active, setActive] = useState<number | null>(null)

  // Follow the width of the box the chart sits in.
  useEffect(() => {
    const element = box.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const start = points[0].t
  const end = points[points.length - 1].t
  const span = Math.max(1, end - start)
  const yTicks = niceTicks(Math.max(1, ...points.map((point) => point.value)))
  const top = yTicks[yTicks.length - 1]
  const plotWidth = width - PAD.left - PAD.right
  const plotHeight = HEIGHT - PAD.top - PAD.bottom
  const x = (t: number) => PAD.left + ((t - start) / span) * plotWidth
  const y = (value: number) => PAD.top + plotHeight - (value / top) * plotHeight

  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(point.t).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(end).toFixed(1)},${y(0)} L${x(start).toFixed(1)},${y(0)} Z`
  const last = points[points.length - 1]
  const shown = active === null ? null : points[Math.min(active, points.length - 1)]
  const withMinutes = span < 6 * 3600

  function pointAt(clientX: number) {
    const left = box.current?.getBoundingClientRect().left ?? 0
    const t = start + ((clientX - left - PAD.left) / plotWidth) * span
    setActive(nearestIndex(points, t))
  }

  function onKey(event: React.KeyboardEvent) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const from = active ?? points.length - 1
    setActive(Math.max(0, Math.min(points.length - 1, from + (event.key === 'ArrowLeft' ? -1 : 1))))
  }

  return (
    <div className="chart" ref={box}>
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label={`${title}. Latest: ${last.value.toLocaleString()} ${unit}. Use the left and right arrow keys to read each point.`}
        tabIndex={0}
        onPointerMove={(event) => pointAt(event.clientX)}
        onPointerLeave={() => setActive(null)}
        onFocus={() => setActive(points.length - 1)}
        onBlur={() => setActive(null)}
        onKeyDown={onKey}
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line className={tick === 0 ? 'chart-axis' : 'chart-grid'} x1={PAD.left} x2={width - PAD.right} y1={y(tick)} y2={y(tick)} />
            <text className="chart-tick" x={PAD.left - 8} y={y(tick)} textAnchor="end" dominantBaseline="middle">
              {tick.toLocaleString()}
            </text>
          </g>
        ))}
        {timeTicks(start, end, Math.max(2, Math.floor(plotWidth / 90))).map((tick) => (
          <text key={tick} className="chart-tick" x={x(tick)} y={HEIGHT - 6} textAnchor="middle">
            {clock(tick, withMinutes)}
          </text>
        ))}

        <path className="chart-area" d={area} />
        <path className="chart-line" d={line} />

        {/* The newest reading is the one value labelled on the chart itself. */}
        <circle className="chart-dot" cx={x(last.t)} cy={y(last.value)} r={4} />
        <text className="chart-end" x={x(last.t) + 9} y={y(last.value)} dominantBaseline="middle">
          {last.value.toLocaleString()}
        </text>

        {shown && (
          <g>
            <line className="chart-cross" x1={x(shown.t)} x2={x(shown.t)} y1={PAD.top} y2={PAD.top + plotHeight} />
            <circle className="chart-dot" cx={x(shown.t)} cy={y(shown.value)} r={4.5} />
          </g>
        )}
      </svg>

      {shown && active !== null && (
        <div
          className="chart-tip"
          role="status"
          style={{ left: Math.min(Math.max(x(shown.t), 70), width - 70), top: Math.max(0, y(shown.value) - 14) }}
        >
          <strong>
            {shown.value.toLocaleString()} {unit}
          </strong>
          {detail?.(active) && <span>{detail(active)}</span>}
          <span>{new Date(shown.t * 1000).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</span>
        </div>
      )}
    </div>
  )
}
