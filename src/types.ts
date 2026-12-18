// The shape of one thing sold in the game's store.
export type ItemKind = 'pass' | 'product'

export type Category =
  | 'Season pass'
  | 'Permanent boost'
  | 'Pet slots'
  | 'Currency'
  | 'Loot box'
  | 'Timed boost'
  | 'Bundle'
  | 'Utility'

export interface StoreItem {
  id: string // our own short name, also the icon file name
  robloxId: number // the id Roblox uses, for matching live data
  name: string
  kind: ItemKind // a game pass is bought once; a developer product can be bought again and again
  category: Category
  price: number // in Robux
  description: string
}

export type SortKey = 'price-asc' | 'price-desc' | 'name'

// Live numbers for the game, straight from Roblox.
export interface GameStats {
  playing: number
  visits: number
  favorites: number
  upVotes: number
  downVotes: number
}

// Where a piece of data currently stands.
export type LoadStatus = 'loading' | 'live' | 'offline'

export type HatId = 'none' | 'GoldCrown' | 'PartyHat' | 'TopHat' | 'Sunglasses' | 'StrawHat' | 'ChefHat' | 'PropellerBeanie' | 'FrogHat'

// The weekly mayor election, as returned by this site's own /api/mayor.
export interface Election {
  week: number
  deadline: number // when voting closes, in Unix seconds
  mayor: string | null // id of the bear in office, or null while the office is empty
  term: number
  totalVotes: number
  candidates: { id: string; votes: number; share: number }[]
  history: { week: number; mayor: string; share: number; votes: number }[]
}

// One item's sales, from this site's own password-protected /api/sales.
export interface Sale {
  robloxId: number
  count: number
  robux: number // 0 for game passes: the game records only how many were sold
}

// Game-wide totals, as returned by this site's own public /api/stats.
export interface Counters {
  fishEaten: number
  lb: number
  coins: number
  fishSold: number
  boxes: number
  levelUps: number
  bossHelps: number
  trades: number
}

export interface GameTotals {
  since: number | null // when the game began counting, in Unix seconds
  updated: number | null
  totals: Counters // everything since counting began
  days: { date: string; totals: Counters }[] // the last seven UTC days, oldest first; the last one is today
}

// Private sales figures, only sent to someone who typed the right password.
export interface SalesData {
  since: number | null
  sales: Sale[]
  days: { date: string; sales: Sale[] }[] // the last seven days, oldest first
}

// Where the Sales tab stands: waiting for a password, checking it, showing
// numbers, told the password was wrong, or unable to reach the server.
export type SalesStatus = 'locked' | 'loading' | 'open' | 'wrong' | 'offline'

export type TabId = 'live' | 'store' | 'sales'

// One of the game's lobby leaderboards, from this site's own /api/leaderboards.
export interface Board {
  id: string
  title: string
  unit: 'lb' | 'seconds'
  entries: { rank: number; value: number; name: string; username: string | null; avatar: string | null }[]
}

// Player counts over time, as returned by this site's own /api/players.
export interface PlayerHistory {
  slotSeconds: number
  points: { t: number; players: number; servers: number }[] // the last 24 hours, one per 10-minute slot
  days: { date: string; peak: number | null; average: number | null }[] // the last seven UTC days, oldest first
}

// One running server of the game, from Roblox's public server list.
export interface GameServer {
  id: string
  playing: number
  maxPlayers: number
  fps: number
  ping: number
}

// One reading on a line chart: a time in Unix seconds and a value.
export interface Sample {
  t: number
  value: number
}
