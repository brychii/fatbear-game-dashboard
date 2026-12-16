// The game's lobby leaderboards, for the dashboard's Live tab.
//
// The game keeps each board in a Roblox "ordered" data store: one entry per
// player, keyed by their user id, holding a whole number. This function reads
// the top ten of each board with the private API key, then looks up each
// player's public username and avatar picture.

const UNIVERSE_ID = '10768903938'
const TOP = 10

// The boards, copied from the game's WeeklyBoardsConfig. Stored numbers are
// whole, so each board has a scale to turn them back into LB or seconds.
const BOARDS = [
  { id: 'WeeklyLB', title: 'Fattest this week', unit: 'lb', scale: 10, weekly: true, ascending: false },
  { id: 'AllTimeLB', title: 'Fattest of all time', unit: 'lb', scale: 10, weekly: false, ascending: false },
  { id: 'Obby', title: 'Fastest obby', unit: 'seconds', scale: 1000, weekly: false, ascending: true },
]

// The game's week id, such as "2026W51": weeks run Monday to Monday in UTC
// and are numbered by the year their Thursday falls in.
export function weekId(now = Date.now()) {
  const days = Math.floor(now / 86400_000)
  const monday = Math.floor((days + 3) / 7) * 7 - 3 // 1 January 1970 was a Thursday
  const thursday = new Date((monday + 3) * 86400_000)
  const dayOfYear = Math.floor((thursday.getTime() - Date.UTC(thursday.getUTCFullYear(), 0, 1)) / 86400_000) + 1
  const week = Math.floor((dayOfYear - 1) / 7) + 1
  return `${thursday.getUTCFullYear()}W${String(week).padStart(2, '0')}`
}

async function readTop(board, apiKey) {
  const store = board.weekly ? `WB_${board.id}_${weekId()}` : `WB_${board.id}`
  const order = board.ascending ? 'value' : 'value desc'
  const url =
    `https://apis.roblox.com/cloud/v2/universes/${UNIVERSE_ID}/ordered-data-stores/${encodeURIComponent(store)}` +
    `/scopes/global/entries?maxPageSize=${TOP}&orderBy=${encodeURIComponent(order)}`
  const response = await fetch(url, { headers: { 'x-api-key': apiKey } })
  if (response.status === 404) return []
  if (response.status === 401 || response.status === 403) throw new Error('needs-permission')
  if (!response.ok) throw new Error(`Roblox answered ${response.status}`)
  const body = await response.json()
  return (body.orderedDataStoreEntries ?? [])
    .map((entry) => ({ userId: Number(entry.id), value: Number(entry.value) / board.scale }))
    .filter((entry) => Number.isFinite(entry.userId) && entry.userId > 0)
}

// Public Roblox lookups (no key needed): usernames, then avatar head shots.
async function lookUpPlayers(userIds) {
  const players = new Map()
  if (userIds.length === 0) return players
  try {
    const names = await fetch('https://users.roblox.com/v1/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ userIds, excludeBannedUsers: false }),
    }).then((response) => response.json())
    for (const user of names.data ?? []) players.set(user.id, { name: user.name, displayName: user.displayName, avatar: null })

    const pictures = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userIds.join(',')}&size=48x48&format=Png&isCircular=true`,
    ).then((response) => response.json())
    for (const picture of pictures.data ?? []) {
      const player = players.get(picture.targetId)
      if (player && picture.state === 'Completed') player.avatar = picture.imageUrl
    }
  } catch {
    // Names and pictures are extras: without them the board still lists ranks and scores.
  }
  return players
}

export default async function handler(request, response) {
  const apiKey = process.env.ROBLOX_API_KEY
  if (!apiKey) {
    response.status(503).json({ error: 'not-configured' })
    return
  }

  try {
    const tops = await Promise.all(BOARDS.map((board) => readTop(board, apiKey)))
    const players = await lookUpPlayers([...new Set(tops.flat().map((entry) => entry.userId))])

    response.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=600')
    response.status(200).json({
      boards: BOARDS.map((board, index) => ({
        id: board.id,
        title: board.title,
        unit: board.unit,
        entries: tops[index].map((entry, place) => ({
          rank: place + 1,
          value: entry.value,
          name: players.get(entry.userId)?.displayName ?? 'A bear',
          username: players.get(entry.userId)?.name ?? null,
          avatar: players.get(entry.userId)?.avatar ?? null,
        })),
      })),
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'needs-permission') {
      // The API key can read ordinary data stores but has not been given ordered ones yet.
      response.status(503).json({ error: 'needs-permission' })
      return
    }
    response.status(502).json({ error: 'roblox-unavailable' })
  }
}
