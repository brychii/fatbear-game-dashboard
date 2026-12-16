import { useEffect, useState } from 'react'

// The current time in Unix seconds, updated on a timer so anything that
// counts down re-draws itself.
export function useNow(everyMs = 1000) {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000))

  useEffect(() => {
    const timer = setInterval(() => setNow(Math.floor(Date.now() / 1000)), everyMs)
    return () => clearInterval(timer)
  }, [everyMs])

  return now
}
