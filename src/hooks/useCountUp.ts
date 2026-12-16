import { useEffect, useRef, useState } from 'react'

// A custom hook that animates a number: when `target` changes, the returned
// value counts smoothly from the old number to the new one.
export function useCountUp(target: number, durationMs = 600) {
  const [display, setDisplay] = useState(target)
  const fromRef = useRef(target)

  useEffect(() => {
    const from = fromRef.current
    const startTime = performance.now()
    let frameId = 0

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - progress, 3) // fast at first, slow at the end
      const value = Math.round(from + (target - from) * eased)
      setDisplay(value)
      fromRef.current = value
      if (progress < 1) frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)

    // If the target changes mid-animation, stop this one before starting the next.
    return () => cancelAnimationFrame(frameId)
  }, [target, durationMs])

  return display
}
