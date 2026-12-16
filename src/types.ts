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

// Game-wide totals and store sales, as returned by this site's own /api/stats.
export interface Sale {
  robloxId: number
  count: number
  robux: number // 0 for game passes: the game records only how many were sold
}

export interface GameTotals {
  since: number | null // when the game began counting, in Unix seconds
  updated: number | null
  totals: {
    fishEaten: number
    lb: number
    coins: number
    fishSold: number
    boxes: number
    levelUps: number
    bossHelps: number
    trades: number
  }
  sales: Sale[]
  days: { date: string; sales: Sale[] }[] // the last seven days, oldest first
}

export type TabId = 'live' | 'store' | 'sales'
