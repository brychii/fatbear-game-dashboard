// Shared by the server functions in this folder (the leading underscore
// keeps Vercel from turning this file into a web address of its own).
//
// The game saves data in Roblox DataStores, which only the game's owner can
// read. These functions read them with a private API key kept in Vercel's
// settings as ROBLOX_API_KEY, never in this code.

const UNIVERSE_ID = '10768903938'
const ENTRY_URL = `https://apis.roblox.com/datastores/v1/universes/${UNIVERSE_ID}/standard-datastores/datastore/entries/entry`

// Read one saved value. A missing entry comes back as null.
export async function readEntry(storeName, key, apiKey) {
  const url = `${ENTRY_URL}?datastoreName=${encodeURIComponent(storeName)}&entryKey=${encodeURIComponent(key)}`
  const response = await fetch(url, { headers: { 'x-api-key': apiKey } })
  if (response.status === 404) return null
  if (!response.ok) throw new Error(`Roblox answered ${response.status}`)
  return response.json()
}

// An empty Luau table can arrive as an empty list, so only trust real objects.
export function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
}
