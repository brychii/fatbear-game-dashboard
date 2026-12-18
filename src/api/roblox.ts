import type { GameServer, GameStats, StoreItem } from '../types'

const UNIVERSE_ID = 10768903938
const PLACE_ID = 102293294473654

// Some products are parked at a huge placeholder price so nobody buys them.
// Anything at or above this is treated as not really for sale.
const PLACEHOLDER_PRICE = 100_000

// Small helper: fetch a URL and turn the reply into data, or throw if it failed.
async function getJson(url: string) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return response.json()
}

// Players online, visits, favourites and votes. Two requests, sent at the same time.
export async function fetchGameStats(): Promise<GameStats> {
  const [games, votes] = await Promise.all([
    getJson(`/rbx-games/v1/games?universeIds=${UNIVERSE_ID}`),
    getJson(`/rbx-games/v1/games/votes?universeIds=${UNIVERSE_ID}`),
  ])
  const game = games.data[0]
  const vote = votes.data[0]
  return {
    playing: game.playing,
    visits: game.visits,
    favorites: game.favoritedCount,
    upVotes: vote.upVotes,
    downVotes: vote.downVotes,
  }
}

// The store as Roblox has it right now. Roblox knows names and prices; our own
// list knows the icon and category, so the two are matched up by Roblox id.
export async function fetchStoreItems(known: StoreItem[]): Promise<StoreItem[]> {
  const [passes, products] = await Promise.all([
    getJson(`/rbx-apis/game-passes/v1/universes/${UNIVERSE_ID}/game-passes?passView=Full&pageSize=100`),
    getJson(`/rbx-apis/developer-products/v2/universes/${UNIVERSE_ID}/developerproducts?limit=100`),
  ])

  const byRobloxId = new Map(known.map((item) => [item.robloxId, item]))
  const live: StoreItem[] = []

  for (const pass of passes.gamePasses) {
    if (!pass.isForSale || pass.price >= PLACEHOLDER_PRICE) continue // skip items taken off sale
    const local = byRobloxId.get(pass.id)
    live.push({
      id: local?.id ?? 'unknown',
      robloxId: pass.id,
      name: pass.displayName ?? pass.name,
      kind: 'pass',
      category: local?.category ?? 'Utility',
      price: pass.price,
      description: local?.description ?? pass.displayDescription ?? '',
    })
  }

  for (const product of products.developerProducts) {
    if (!product.IsForSale || product.PriceInRobux >= PLACEHOLDER_PRICE) continue
    const local = byRobloxId.get(product.ProductId)
    live.push({
      id: local?.id ?? 'unknown',
      robloxId: product.ProductId,
      name: product.displayName ?? product.Name,
      kind: 'product',
      category: local?.category ?? 'Utility',
      price: product.PriceInRobux,
      description: local?.description ?? product.displayDescription ?? '',
    })
  }

  return live
}

// Every public server that is running right now, fullest first.
export async function fetchServers(): Promise<GameServer[]> {
  const reply = await getJson(`/rbx-games/v1/games/${PLACE_ID}/servers/Public?limit=100&sortOrder=Desc`)
  return (reply.data as GameServer[])
    .map((server) => ({
      id: server.id,
      playing: server.playing ?? 0,
      maxPlayers: server.maxPlayers ?? 0,
      fps: server.fps ?? 0,
      ping: server.ping ?? 0,
    }))
    .sort((a, b) => b.playing - a.playing)
}
