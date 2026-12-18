// Game-wide totals for the dashboard's Live tab: fish eaten, coins earned and so on.
//
// A script in the game (ServerScriptService.DashboardStats) adds each
// server's counts to the DataStore "Dashboard_v1" once a minute: one entry
// of all-time totals, and one entry per UTC day. This function returns the
// all-time totals and the last seven days. Sales figures live in the same
// entries but are private: they are served by sales.js, which asks for a password.

import { asObject, readEntry } from './_roblox.js'

const STORE = 'Dashboard_v1'
const DAYS = 7

// The game's counter names, and the names the dashboard uses for them.
const NAMES = {
  fishEaten: 'FishEaten',
  lb: 'LB',
  coins: 'Coins',
  fishSold: 'FishSold',
  boxes: 'Boxes',
  levelUps: 'LevelUps',
  bossHelps: 'BossHelps',
  trades: 'Trades',
}

// Pick out the public counters from one saved entry, with 0 for anything missing.
function publicTotals(entry) {
  const saved = asObject(entry?.Totals)
  return Object.fromEntries(Object.entries(NAMES).map(([ours, theirs]) => [ours, Number(saved[theirs]) || 0]))
}

// The last seven UTC dates, oldest first, as "2026-12-16".
export function recentDates(now = new Date()) {
  return Array.from({ length: DAYS }, (_, index) =>
    new Date(now.getTime() - (DAYS - 1 - index) * 86400_000).toISOString().slice(0, 10),
  )
}

// `days` is a list of { date, entry }, oldest first; a missing entry counts as a day of zeros.
export function summarize(allTime, days = []) {
  return {
    since: allTime.Since ?? null, // when counting began, in Unix seconds
    updated: allTime.Updated ?? null,
    totals: publicTotals(allTime),
    days: days.map(({ date, entry }) => ({ date, totals: publicTotals(entry) })),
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
    const [allTime, ...entries] = await Promise.all([
      readEntry(STORE, 'Totals', apiKey),
      ...dates.map((date) => readEntry(STORE, `D${date.replaceAll('-', '')}`, apiKey)),
    ])
    if (!allTime) {
      // The game hasn't saved anything yet (nobody has played since the counting script was published).
      response.status(404).json({ error: 'no-data' })
      return
    }

    // Let Vercel reuse this answer for a minute so Roblox isn't asked on every page view.
    response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
    response.status(200).json(summarize(allTime, dates.map((date, index) => ({ date, entry: entries[index] }))))
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
