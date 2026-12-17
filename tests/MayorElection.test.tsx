import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { MayorElection } from '../src/components/MayorElection'
import type { Election } from '../src/types'

// The portraits need a real graphics card, so the test swaps them out.
vi.mock('../src/hooks/useMayorPortraits', () => ({ useMayorPortraits: () => ({}) }))

const NOW = Date.UTC(2026, 11, 16, 20) / 1000 // Wednesday, two days before the result
const election: Election = {
  week: 1,
  deadline: Date.UTC(2026, 11, 18, 20) / 1000,
  mayor: null,
  term: 0,
  totalVotes: 61,
  candidates: [
    { id: 'Baron', votes: 10, share: 10 / 61 },
    { id: 'Grizzle', votes: 9, share: 9 / 61 },
    { id: 'Gill', votes: 42, share: 42 / 61 },
  ],
  history: [],
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW * 1000)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('MayorElection', () => {
  it('shows each candidate with a rounded share of the vote', () => {
    render(<MayorElection election={election} status="live" />)
    expect(screen.getByText('Captain Gill')).toBeInTheDocument()
    expect(screen.getByText('69%')).toBeInTheDocument()
    expect(screen.getByText('16%')).toBeInTheDocument()
    expect(screen.getByText('42 votes')).toBeInTheDocument()
  })

  it('tags only the front-runner as leading', () => {
    render(<MayorElection election={election} status="live" />)
    const tags = screen.getAllByText('Leading')
    expect(tags).toHaveLength(1)
    expect(tags[0].closest('li')).toHaveTextContent('Captain Gill')
  })

  it('counts down to the deadline', () => {
    render(<MayorElection election={election} status="live" />)
    expect(screen.getByText('2d 0h 00m 00s')).toBeInTheDocument()
  })

  it('says the office is empty before the first election ends', () => {
    render(<MayorElection election={election} status="live" />)
    expect(screen.getByText(/office is empty/i)).toBeInTheDocument()
  })

  it('shows all six candidates, without vote numbers, when live data is unavailable', () => {
    render(<MayorElection election={null} status="offline" />)
    expect(screen.getAllByRole('listitem').filter((li) => li.className.includes('candidate'))).toHaveLength(6)
    expect(screen.queryByText(/votes$/)).not.toBeInTheDocument()
    expect(screen.getByText(/not connected/i)).toBeInTheDocument()
  })
})
