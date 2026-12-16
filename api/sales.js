// Store sales for the dashboard's Sales tab. Private: the caller must send
// the dashboard password, which is compared here on the server against
// SALES_PASSWORD from Vercel's settings. The browser never receives the
// sales figures, or the password, unless the right one was typed in.

import { createHash, timingSafeEqual } from 'node:crypto'
import { asObject, readEntry } from './_roblox.js'

const STORE = 'Dashboard_v1'
const DAYS = 7

// Compare two secrets without leaking, through timing, how much of a guess was right.
function samePassword(given, expected) {
  const hash = (text) => createHash('sha256').update(String(text)).digest()
  return timingSafeEqual(hash(given), hash(expected))
}

// {"3728030054": {N: 2, Robux: 98}} -> [{robloxId: 3728030054, count: 2, robux: 98}]
function salesList(sales) {
  return Object.entries(asObject(sales)).map(([id, sale]) => ({
    robloxId: Number(id),
    count: Number(sale?.N) || 0,
    robux: Number(sale?.Robux) || 0, // 0 for game passes: the game records the count only
  }))
}

// The last seven UTC dates, oldest first, as "2026-12-16".
function recentDates(now = new Date()) {
  return Array.from({ length: DAYS }, (_, index) =>
    new Date(now.getTime() - (DAYS - 1 - index) * 86400_000).toISOString().slice(0, 10),
  )
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'private, no-store') // never keep a copy of private numbers

  const apiKey = process.env.ROBLOX_API_KEY
  const password = process.env.SALES_PASSWORD
  if (!apiKey || !password) {
    response.status(503).json({ error: 'not-configured' })
    return
  }
  const given = request.headers['x-dashboard-password']
  if (typeof given !== 'string' || !samePassword(given, password)) {
    response.status(401).json({ error: 'wrong-password' })
    return
  }

  try {
    const dates = recentDates()
    const [allTime, ...entries] = await Promise.all([
      readEntry(STORE, 'Totals', apiKey),
      ...dates.map((date) => readEntry(STORE, `D${date.replaceAll('-', '')}`, apiKey)),
    ])
    response.status(200).json({
      since: allTime?.Since ?? null,
      sales: salesList(allTime?.Sales),
      days: dates.map((date, index) => ({ date, sales: salesList(entries[index]?.Sales) })),
    })
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
