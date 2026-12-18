// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import leaderboards, { weekId } from '../api/leaderboards.js'
import mayor, { summarize as summarizeElection } from '../api/mayor.js'
import players, { summarize as summarizePlayers } from '../api/players.js'
import sales from '../api/sales.js'
import stats, { recentDates, summarize as summarizeStats } from '../api/stats.js'

// A stand-in for Vercel's response object that records what was sent.
function fakeResponse() {
  const sent = { code: 0, body: undefined as any, headers: {} as Record<string, string> }
  const response = {
    status(code: number) { sent.code = code; return response },
    json(body: unknown) { sent.body = body },
    setHeader(name: string, value: string) { sent.headers[name] = value },
  }
  return { response, sent }
}

// Answer Roblox requests by data store entry key. Anything not listed is "not found".
function mockRoblox(entries: Record<string, unknown>) {
  const fetchMock = vi.fn(async (url: string) => {
    const key = new URL(url).searchParams.get('entryKey') ?? ''
    return key in entries ? { ok: true, status: 200, json: async () => entries[key] } : { ok: false, status: 404 }
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

beforeEach(() => {
  vi.stubEnv('ROBLOX_API_KEY', 'test-key')
  vi.stubEnv('SALES_PASSWORD', 'salmon')
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
})

describe('mayor election', () => {
  it('turns vote counts into shares that add up to 1', () => {
    const result = summarizeElection({ Week: 1, Candidates: ['Baron', 'Grizzle', 'Gill'] }, { Baron: 10, Grizzle: 9, Gill: 42 })
    expect(result.totalVotes).toBe(61)
    expect(result.candidates.find((c: any) => c.id === 'Gill').share).toBeCloseTo(42 / 61)
    expect(result.candidates.reduce((sum: number, c: any) => sum + c.share, 0)).toBeCloseTo(1)
  })

  it('handles a week with no votes, which Roblox sends as an empty list', () => {
    const result = summarizeElection({ Week: 2, Mayor: 'Baron', Term: 1, Candidates: ['Baron', 'DJ'] }, [])
    expect(result.totalVotes).toBe(0)
    expect(result.candidates.every((c: any) => c.share === 0)).toBe(true)
  })

  it('works out the Friday deadline from the week number', () => {
    const { deadline } = summarizeElection({ Week: 1, Candidates: [] }, {})
    expect(new Date(deadline * 1000).toISOString()).toBe('2026-12-18T20:00:00.000Z')
  })

  it('answers 503 when the API key is not set up', async () => {
    vi.stubEnv('ROBLOX_API_KEY', '')
    const { response, sent } = fakeResponse()
    await mayor({}, response)
    expect(sent).toMatchObject({ code: 503, body: { error: 'not-configured' } })
  })

  it('sends the key to Roblox and returns the election', async () => {
    const fetchMock = mockRoblox({ State: { Week: 1, Candidates: ['Gill'] }, W1: { Gill: 5 } })
    const { response, sent } = fakeResponse()
    await mayor({}, response)
    expect(sent.code).toBe(200)
    expect(sent.body.totalVotes).toBe(5)
    expect((fetchMock.mock.calls[0] as any)[1].headers['x-api-key']).toBe('test-key')
  })

  it('answers 502, not a crash, when Roblox refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403 })))
    const { response, sent } = fakeResponse()
    await mayor({}, response)
    expect(sent.code).toBe(502)
  })
})

describe('game-wide totals', () => {
  it('fills in zero for anything the game has not counted yet', () => {
    const result = summarizeStats({ Since: 100, Totals: { FishEaten: 13, LB: 25256.3 } })
    expect(result.totals).toMatchObject({ fishEaten: 13, lb: 25256.3, coins: 0, trades: 0 })
  })

  it('never includes sales in the public answer', async () => {
    mockRoblox({ Totals: { Totals: { FishEaten: 1 }, Sales: { 3728030054: { N: 3, Robux: 147 } } } })
    const { response, sent } = fakeResponse()
    await stats({}, response)
    expect(sent.code).toBe(200)
    expect(JSON.stringify(sent.body)).not.toContain('147')
    expect(sent.body.sales).toBeUndefined()
  })

  it('lists the last seven days, oldest first, ending today', () => {
    const dates = recentDates(new Date('2026-12-18T06:00:00Z'))
    expect(dates).toHaveLength(7)
    expect(dates[0]).toBe('2026-12-12')
    expect(dates.at(-1)).toBe('2026-12-18')
  })

  it('returns a day of zeros for a day the game saved nothing', () => {
    const result = summarizeStats({ Totals: { FishEaten: 9 } }, [
      { date: '2026-12-15', entry: null },
      { date: '2026-12-16', entry: { Totals: { FishEaten: 9, LB: 120.5 }, Sales: { 1: { N: 2, Robux: 98 } } } },
    ])
    expect(result.days[0]).toEqual({ date: '2026-12-15', totals: expect.objectContaining({ fishEaten: 0, lb: 0 }) })
    expect(result.days[1].totals).toMatchObject({ fishEaten: 9, lb: 120.5 })
    expect(JSON.stringify(result)).not.toContain('98') // a day's sales stay private too
  })

  it('reads the all-time entry and one entry per day', async () => {
    const fetchMock = mockRoblox({ Totals: { Totals: { FishEaten: 3 } } })
    const { response, sent } = fakeResponse()
    await stats({}, response)
    expect(fetchMock).toHaveBeenCalledTimes(8)
    expect(sent.body.days).toHaveLength(7)
  })

  it('answers 404 before the game has saved anything', async () => {
    mockRoblox({})
    const { response, sent } = fakeResponse()
    await stats({}, response)
    expect(sent).toMatchObject({ code: 404, body: { error: 'no-data' } })
  })
})

describe('sales (password protected)', () => {
  const entries = { Totals: { Since: 100, Sales: { 3728030054: { N: 3, Robux: 147 } } } }

  it('refuses a request with no password, without asking Roblox anything', async () => {
    const fetchMock = mockRoblox(entries)
    const { response, sent } = fakeResponse()
    await sales({ headers: {} }, response)
    expect(sent.code).toBe(401)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refuses a wrong password', async () => {
    mockRoblox(entries)
    const { response, sent } = fakeResponse()
    await sales({ headers: { 'x-dashboard-password': 'Salmon' } }, response)
    expect(sent.code).toBe(401)
    expect(sent.body).toEqual({ error: 'wrong-password' })
  })

  it('returns sales for the right password and tells browsers not to keep a copy', async () => {
    mockRoblox(entries)
    const { response, sent } = fakeResponse()
    await sales({ headers: { 'x-dashboard-password': 'salmon' } }, response)
    expect(sent.code).toBe(200)
    expect(sent.body.sales).toEqual([{ robloxId: 3728030054, count: 3, robux: 147 }])
    expect(sent.body.days).toHaveLength(7)
    expect(sent.headers['Cache-Control']).toBe('private, no-store')
  })

  it('stays closed if no password has been configured at all', async () => {
    vi.stubEnv('SALES_PASSWORD', '')
    mockRoblox(entries)
    const { response, sent } = fakeResponse()
    await sales({ headers: { 'x-dashboard-password': '' } }, response)
    expect(sent.code).toBe(503)
  })
})

describe('leaderboards', () => {
  it('names weeks the way the game does', () => {
    expect(weekId(Date.UTC(2026, 11, 16))).toBe('2026W51') // a Wednesday
    expect(weekId(Date.UTC(2026, 11, 14))).toBe('2026W51') // that week's Monday
    expect(weekId(Date.UTC(2026, 11, 13))).toBe('2026W50') // the Sunday before
  })

  it('says the key needs another permission when Roblox answers 403', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 403 })))
    const { response, sent } = fakeResponse()
    await leaderboards({}, response)
    expect(sent).toMatchObject({ code: 503, body: { error: 'needs-permission' } })
  })

  it('ranks entries and scales stored numbers back to real values', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (url.includes('users.roblox.com')) return { json: async () => ({ data: [{ id: 11, name: 'bearone', displayName: 'Bear One' }] }) }
      if (url.includes('thumbnails')) return { json: async () => ({ data: [] }) }
      if (url.includes('WB_Obby')) return { ok: true, status: 200, json: async () => ({ orderedDataStoreEntries: [{ id: '11', value: 41250 }] }) }
      return { ok: false, status: 404 }
    }))
    const { response, sent } = fakeResponse()
    await leaderboards({}, response)
    const obby = sent.body.boards.find((board: any) => board.id === 'Obby')
    expect(obby.entries).toEqual([{ rank: 1, value: 41.25, name: 'Bear One', username: 'bearone', avatar: null }])
  })
})

describe('player history', () => {
  const dayStart = Date.UTC(2026, 11, 18) / 1000
  const days = [
    { date: '2026-12-17', entry: null },
    { date: '2026-12-18', entry: { Slots: { 3: { P: 7, S: 1 }, 4: { P: 19, S: 2 }, 6: { P: 5, S: 1 } } } },
  ]

  it('is null until the game has recorded something', () => {
    expect(summarizePlayers([{ date: '2026-12-18', entry: null }], dayStart + 5000)).toBeNull()
  })

  it('starts at the first recording and counts an unrecorded slot after it as zero players', () => {
    const result = summarizePlayers(days, dayStart + 7 * 600 + 30)!
    expect(result.points.map((point: any) => point.players)).toEqual([7, 19, 0, 5])
    expect(result.points[0].t).toBe(dayStart + 3 * 600)
    expect(result.points[1].servers).toBe(2)
  })

  it('leaves out the slot in progress until servers have had time to report', () => {
    const early = summarizePlayers(days, dayStart + 6 * 600 + 30)!
    expect(early.points.at(-1).players).toBe(0) // slot 5; slot 6 began 30 seconds ago
    const later = summarizePlayers(days, dayStart + 6 * 600 + 150)!
    expect(later.points.at(-1).players).toBe(5)
  })

  it('gives each day a peak and an average, and nothing for days before recording began', () => {
    const result = summarizePlayers(days, dayStart + 7 * 600 + 30)!
    expect(result.days[0]).toEqual({ date: '2026-12-17', peak: null, average: null })
    expect(result.days[1]).toEqual({ date: '2026-12-18', peak: 19, average: 7.8 }) // (7 + 19 + 0 + 5) / 4
  })

  it('answers 404 before the first recording and 503 without an API key', async () => {
    mockRoblox({})
    const first = fakeResponse()
    await players({}, first.response)
    expect(first.sent.code).toBe(404)

    vi.stubEnv('ROBLOX_API_KEY', '')
    const second = fakeResponse()
    await players({}, second.response)
    expect(second.sent.code).toBe(503)
  })
})
