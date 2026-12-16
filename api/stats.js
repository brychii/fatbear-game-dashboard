// Game-wide totals and store sales, for the dashboard's Live and Sales tabs.
//
// A script in the game (ServerScriptService.DashboardStats) adds each
// server's counts to the DataStore "Dashboard_v1" once a minute: one entry of
// all-time totals, and one entry per day. This function reads the all-time
// entry and the last seven days. No player names or ids are stored there.

import { asObject, readEntry } from './_roblox.js'

const STORE = 'Dashboard_v1'
const DAYS = 7

// {"3728030054": {N: 2, Robux: 98}} -> [{robloxId: 3728030054, count: 2, robux: 98}]
function salesList(sales) {
  return Object.entries(asObject(sales)).map(([id, sale]) => ({
    robloxId: Number(id),
    count: Number(sale?.N) || 0,
    robux: Number(sale?.Robux) || 0, // 0 for game passes: the game records the count only
  }))
}

export function summarize(allTime, days) {
  const totals = asObject(allTime.Totals)
  const number = (name) => Number(totals[name]) || 0
  return {
    since: allTime.Since ?? null, // when counting began, in Unix seconds
    updated: allTime.Updated ?? null,
    totals: {
      fishEaten: number('FishEaten'),
      lb: number('LB'),
      coins: number('Coins'),
      fishSold: number('FishSold'),
      boxes: number('Boxes'),
      levelUps: number('LevelUps'),
      bossHelps: number('BossHelps'),
      trades: number('Trades'),
    },
    sales: salesList(allTime.Sales),
    days: days.map(({ date, entry }) => ({ date, sales: salesList(entry?.Sales) })),
  }
}

// The last seven UTC dates, oldest first, as "20261216" style keys.
function recentDates(now = new Date()) {
  return Array.from({ length: DAYS }, (_, index) => {
    const day = new Date(now.getTime() - (DAYS - 1 - index) * 86400_000)
    return day.toISOString().slice(0, 10)
  })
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
      // The game hasn't saved anything yet (the counting script isn't published, or nobody has played since).
      response.status(404).json({ error: 'no-data' })
      return
    }

    response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
    response.status(200).json(summarize(allTime, dates.map((date, index) => ({ date, entry: entries[index] }))))
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
