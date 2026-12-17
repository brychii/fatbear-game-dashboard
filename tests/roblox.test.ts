import { afterEach, describe, expect, it, vi } from 'vitest'
import { fetchGameStats, fetchStoreItems } from '../src/api/roblox'
import type { StoreItem } from '../src/types'

// Stand in for the network: answer each URL from a small table.
function mockFetch(replies: Record<string, unknown>, ok = true) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      const match = Object.keys(replies).find((part) => url.includes(part))
      return { ok, status: ok ? 200 : 500, json: async () => replies[match ?? ''] }
    }),
  )
}

afterEach(() => vi.unstubAllGlobals())

const known: StoreItem[] = [
  { id: 'VIP', robloxId: 1, name: 'Old VIP name', kind: 'pass', category: 'Permanent boost', price: 100, description: 'Golden name tag.' },
]

describe('fetchStoreItems', () => {
  const replies = {
    'game-passes': {
      gamePasses: [
        { id: 1, displayName: 'VIP Bear', price: 199, isForSale: true },
        { id: 2, displayName: 'Retired pass', price: 349, isForSale: false },
        { id: 3, name: 'Brand new pass', price: 99, isForSale: true, displayDescription: 'From Roblox.' },
      ],
    },
    developerproducts: {
      developerProducts: [
        { ProductId: 10, Name: 'Pouch of Coins', PriceInRobux: 49, IsForSale: true },
        { ProductId: 11, Name: 'Parked product', PriceInRobux: 999_999, IsForSale: true },
      ],
    },
  }

  it('uses the live name and price but keeps our own icon and category', async () => {
    mockFetch(replies)
    const vip = (await fetchStoreItems(known)).find((item) => item.robloxId === 1)
    expect(vip).toMatchObject({ id: 'VIP', name: 'VIP Bear', price: 199, category: 'Permanent boost', kind: 'pass' })
  })

  it('leaves out passes that are off sale', async () => {
    mockFetch(replies)
    const ids = (await fetchStoreItems(known)).map((item) => item.robloxId)
    expect(ids).not.toContain(2)
  })

  it('leaves out products parked at a placeholder price', async () => {
    mockFetch(replies)
    const ids = (await fetchStoreItems(known)).map((item) => item.robloxId)
    expect(ids).toContain(10)
    expect(ids).not.toContain(11)
  })

  it('still lists an item we have never seen, with safe defaults', async () => {
    mockFetch(replies)
    const fresh = (await fetchStoreItems(known)).find((item) => item.robloxId === 3)
    expect(fresh).toMatchObject({ id: 'unknown', name: 'Brand new pass', category: 'Utility', description: 'From Roblox.' })
  })

  it('throws when Roblox answers with an error, so the caller can fall back', async () => {
    mockFetch(replies, false)
    await expect(fetchStoreItems(known)).rejects.toThrow('Request failed: 500')
  })
})

describe('fetchGameStats', () => {
  it('combines the game and vote replies into one object', async () => {
    mockFetch({
      '/games/votes': { data: [{ upVotes: 37, downVotes: 9 }] },
      '/games?': { data: [{ playing: 7, visits: 14_546, favoritedCount: 217 }] },
    })
    expect(await fetchGameStats()).toEqual({ playing: 7, visits: 14_546, favorites: 217, upVotes: 37, downVotes: 9 })
  })
})
