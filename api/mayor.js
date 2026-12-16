// A small server function that runs on Vercel, not in the browser.
//
// The game saves its weekly mayor election in Roblox DataStores, which only
// the game's owner can read. This function reads them with a private API key
// (kept in Vercel's settings as ROBLOX_API_KEY, never in this code) and hands
// the dashboard just the election numbers.

const UNIVERSE_ID = '10768903938'
const ENTRY_URL = `https://apis.roblox.com/datastores/v1/universes/${UNIVERSE_ID}/standard-datastores/datastore/entries/entry`

// The election calendar, copied from the game's MayorConfig: week 0 started
// on Friday 4 December 2026 at 20:00 UTC, and each week ends on a Friday.
const EPOCH_SECONDS = Date.UTC(2026, 11, 4, 20) / 1000
const WEEK_SECONDS = 7 * 86400

// Read one saved value. A missing entry comes back as null.
async function readEntry(storeName, key, apiKey) {
  const url = `${ENTRY_URL}?datastoreName=${encodeURIComponent(storeName)}&entryKey=${encodeURIComponent(key)}`
  const response = await fetch(url, { headers: { 'x-api-key': apiKey } })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Roblox answered ${response.status}`)
  return response.json()
}

// Turn the game's saved state and vote counts into what the dashboard shows.
export function summarize(state, counts) {
  // An empty Luau table can arrive as an empty list, so only trust objects.
  const votesById = counts && !Array.isArray(counts) ? counts : {}
  const candidates = (state.Candidates ?? []).map((id) => ({ id, votes: Math.max(0, Number(votesById[id]) || 0) }))
  const total = candidates.reduce((sum, candidate) => sum + candidate.votes, 0)
  const history = Array.isArray(state.History) ? state.History : []

  return {
    week: state.Week,
    deadline: EPOCH_SECONDS + (state.Week + 1) * WEEK_SECONDS, // when voting closes, in Unix seconds
    mayor: state.Mayor ?? null, // null while the office is empty
    term: state.Term ?? 0,
    totalVotes: total,
    candidates: candidates.map((candidate) => ({ ...candidate, share: total > 0 ? candidate.votes / total : 0 })),
    history: history.map((result) => ({ week: result.Week, mayor: result.Mayor, share: result.Pct ?? 0, votes: result.Votes ?? 0 })),
  }
}

export default async function handler(request, response) {
  const apiKey = process.env.ROBLOX_API_KEY
  if (!apiKey) {
    response.status(503).json({ error: 'not-configured' })
    return
  }

  try {
    const state = await readEntry('Mayor_v1', 'State', apiKey)
    if (!state || typeof state.Week !== 'number') {
      response.status(404).json({ error: 'no-election' })
      return
    }
    const counts = await readEntry('MayorVotes_v1', `W${state.Week}`, apiKey)

    // Let Vercel reuse this answer for a minute so Roblox isn't asked on every page view.
    response.setHeader('Cache-Control', 's-maxage=60, stale-while-revalidate=300')
    response.status(200).json(summarize(state, counts))
  } catch {
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
