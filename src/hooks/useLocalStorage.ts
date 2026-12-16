import { useEffect, useState } from 'react'

// A custom hook: works like useState, but also saves the value in the
// browser so it is still there after a page refresh.
export function useLocalStorage<T>(key: string, initialValue: T) {
  // Read the saved value once, when the component first appears.
  const [value, setValue] = useState<T>(() => {
    const saved = localStorage.getItem(key)
    return saved !== null ? (JSON.parse(saved) as T) : initialValue
  })

  // Every time the value changes, write it back to storage.
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue] as const
}
