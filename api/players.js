// Player counts over time, for the dashboard's player graphs.
//
// Roblox only reports how many people are playing right now. So the game
// records it: once per 10-minute slot each server adds its player count to
// the DataStore "Dashboard_v1", key "P<yyyymmdd>" (one entry per UTC day).
// Adding the servers together gives players online and servers running for
// that slot. This function returns the last 24 hours slot by slot, and the
// peak and average for each of the last seven days.

import { asObject, readEntry } from './_roblox.js'
import { recentDates } from './stats.js'

const STORE = 'Dashboard_v1'
export const SLOT_SECONDS = 600
const SLOTS_PER_DAY = 86400 / SLOT_SECONDS
const SETTLE_SECONDS = 120 // servers report within a minute or so of a slot starting

// `days` is a list of { date, entry }, oldest first. Returns null if nothing has been recorded.
export function summarize(days, nowSeconds) {
  // Lay every slot of every day out on one timeline.
  const timeline = []
  for (const { date, entry } of days) {
    const dayStart = Date.parse(`${date}T00:00:00Z`) / 1000
    const slots = asObject(asObject(entry).Slots)
    for (let slot = 0; slot < SLOTS_PER_DAY; slot++) {
      const saved = slots[slot]
      timeline.push({
        date,
        t: dayStart + slot * SLOT_SECONDS,
        recorded: saved !== undefined,
        players: Number(saved?.P) || 0,
        servers: Number(saved?.S) || 0,
      })
    }
  }

  // Before the first recording nothing is known. After it, a slot with no
  // recording means no server was running, which is a real zero. The slot
  // in progress is left out until the servers have had time to report.
  const first = timeline.findIndex((slot) => slot.recorded)
  if (first === -1) return null
  const known = timeline.slice(first).filter((slot) => slot.t + SETTLE_SECONDS <= nowSeconds)

  return {
    slotSeconds: SLOT_SECONDS,
    points: known.slice(-SLOTS_PER_DAY).map(({ t, players, servers }) => ({ t, players, servers })),
    days: days.map(({ date }) => {
      const slots = known.filter((slot) => slot.date === date)
      if (slots.length === 0) return { date, peak: null, average: null }
      const total = slots.reduce((sum, slot) => sum + slot.players, 0)
      return {
        date,
        peak: Math.max(...slots.map((slot) => slot.players)),
        average: Math.round((total / slots.length) * 10) / 10,
      }
    }),
  }
}

export default async function handler(request, response) {
  const apiKey = process.env.ROBLOX_API_KEY
  if (!apiKey) {
    response.status(503).json({ error: 'not-configured' })
    return
  }

  try {
    const dates = recentDates()
    const entries = await Promise.all(dates.map((date) => readEntry(STORE, `P${date.replaceAll('-', '')}`, apiKey)))
    const summary = summarize(dates.map((date, index) => ({ date, entry: entries[index] })), Math.floor(Date.now() / 1000))
    if (!summary) {
      // The game hasn't recorded a player count yet (it starts with the game update that added it).
      response.status(404).json({ error: 'no-data' })
      return
    }
    response.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300')
    response.status(200).json(summary)
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
