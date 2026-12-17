import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Wardrobe } from '../src/components/Wardrobe'

afterEach(cleanup)

describe('Wardrobe', () => {
  it('unlocks one hat per stage reached', () => {
    render(<Wardrobe hat="none" bestStage={1} onChange={() => {}} />)
    // Stage 0 and stage 1 hats are open; the rest are locked.
    expect(screen.getByRole('radio', { name: 'Straw Hat' })).toBeEnabled()
    expect(screen.getByRole('radio', { name: 'Party Hat' })).toBeEnabled()
    expect(screen.getByRole('radio', { name: 'Chef Hat, unlocks at Chunky' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: 'Gold Crown, unlocks at Fat Bear King' })).toBeDisabled()
  })

  it('unlocks everything at the top stage', () => {
    render(<Wardrobe hat="none" bestStage={7} onChange={() => {}} />)
    expect(screen.getAllByRole('radio').every((button) => !(button as HTMLButtonElement).disabled)).toBe(true)
  })

  it('marks the hat being worn', () => {
    render(<Wardrobe hat="StrawHat" bestStage={3} onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'Straw Hat' })).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByRole('radio', { name: 'No hat' })).toHaveAttribute('aria-checked', 'false')
  })

  it('reports a click on an unlocked hat and ignores a locked one', () => {
    const onChange = vi.fn()
    render(<Wardrobe hat="none" bestStage={0} onChange={onChange} />)
    fireEvent.click(screen.getByRole('radio', { name: 'Straw Hat' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Party Hat, unlocks at Snacker' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith('StrawHat')
  })
})
