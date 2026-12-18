import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Players } from '../src/components/Players'

const stats = { playing: 7, visits: 100, favorites: 5, upVotes: 3, downVotes: 1 }
const servers = [
  { id: 'a', playing: 5, maxPlayers: 20, fps: 59.9, ping: 104.2 },
  { id: 'b', playing: 2, maxPlayers: 20, fps: 60, ping: 80 },
]

describe('Players', () => {
  it('lists each running server with how full it is', () => {
    render(<Players stats={stats} history={null} session={[]} servers={servers} />)
    expect(screen.getByRole('img', { name: '5 of 20 players' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: '2 of 20 players' })).toBeInTheDocument()
    expect(screen.getByText('104 ms')).toBeInTheDocument()
  })

  it('says so when no servers are running', () => {
    render(<Players stats={stats} history={null} session={[]} servers={[]} />)
    expect(screen.getByText(/No public servers/)).toBeInTheDocument()
  })

  it('draws this visit until the game has recorded history, and says which it is showing', () => {
    const session = [{ t: 0, value: 4 }, { t: 30, value: 9 }, { t: 60, value: 6 }]
    render(<Players stats={stats} history={null} session={session} servers={servers} />)
    expect(screen.getByRole('heading', { name: /since you opened this page/ })).toBeInTheDocument()
    expect(screen.getByText('Peak this visit').nextSibling).toHaveTextContent('9')
  })

  it('uses the recorded history once there is some', () => {
    const history = {
      slotSeconds: 600,
      points: [{ t: 0, players: 12, servers: 1 }, { t: 600, players: 31, servers: 2 }],
      days: [{ date: '2026-12-17', peak: null, average: null }, { date: '2026-12-18', peak: 31, average: 21.5 }],
    }
    render(<Players stats={stats} history={history} session={[]} servers={servers} />)
    expect(screen.getByRole('heading', { name: 'Players online, last 24 hours' })).toBeInTheDocument()
    expect(screen.getByText('Peak, 24 hours').nextSibling).toHaveTextContent('31')
    expect(screen.getByRole('heading', { name: 'Peak players by day' })).toBeInTheDocument()
  })
})
