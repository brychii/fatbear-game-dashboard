// Game-wide totals for the dashboard's Live tab: fish eaten, coins earned and so on.
//
// A script in the game (ServerScriptService.DashboardStats) adds each
// server's counts to the DataStore "Dashboard_v1" once a minute. This
// function returns the public totals only. Sales figures live in the same
// entry but are private: they are served by sales.js, which asks for a password.

import { asObject, readEntry } from './_roblox.js'

export function summarize(allTime) {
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
  }
}

export default async function handler(request, response) {
  const apiKey = process.env.ROBLOX_API_KEY
  if (!apiKey) {
    response.status(503).json({ error: 'not-configured' })
    return
  }

  try {
    const allTime = await readEntry('Dashboard_v1', 'Totals', apiKey)
    if (!allTime) {
      // The game hasn't saved anything yet (nobody has played since the counting script was published).
      response.status(404).json({ error: 'no-data' })
      return
    }

    // Let Vercel reuse this answer for a minute so Roblox isn't asked on every page view.
    response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
    response.status(200).json(summarize(allTime))
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
