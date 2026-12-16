// The six bears who can run for mayor, copied from the game's MayorConfig.
// Each week three of them are on the ballot; the winner's perks apply to
// every player for the following week.

export interface MayorInfo {
  name: string
  theme: string
  color: string // the candidate's campaign colour
  slogan: string
  perks: string[]
  event: string // the special event that can happen while they are in office
}

export const MAYORS: Record<string, MayorInfo> = {
  Baron: {
    name: 'Baron von Bear', theme: 'Economy', color: '#802634', slogan: 'More coins in every paw!',
    perks: ['+5% fish sell price', 'Auction house fee 25% lower', 'Shop upgrades 5% cheaper'], event: 'Gold Rush',
  },
  Gill: {
    name: 'Captain Gill', theme: 'Fishing', color: '#d9a400', slogan: 'Fuller rivers, fatter bears!',
    perks: ['Fish Rush 25% more often', 'Ring fights 10% easier', 'Fish weigh 3% more'], event: 'Fishing Festival',
  },
  Grizzle: {
    name: 'General Grizzle', theme: 'Bosses', color: '#6e8456', slogan: 'Stronger together! Hup, two!',
    perks: ['Bosses 25% more often', '+25% boss damage', '+25% boss rewards'], event: 'Boss Rush',
  },
  Granny: {
    name: 'Granny Honeypaw', theme: 'Rest', color: '#9a7bd0', slogan: 'Rest easy, dearie.',
    perks: ['+2 h offline time', 'AFK pond +10%', 'Day-7 Daily Box: +1 Bear Box'], event: 'Honey Hour',
  },
  DJ: {
    name: 'DJ Bearbeat', theme: 'Parties', color: '#965ae6', slogan: "Every day's a party!",
    perks: ['Events 25% more often', 'Golden Hour +2 min', 'Present Drop +25%'], event: 'Bear Party',
  },
  Luckpaw: {
    name: 'Lady Luckpaw', theme: 'Luck', color: '#3ca0a0', slogan: 'Fortune favors the fluffy.',
    perks: ['+5% Bear Box luck', '+15% mutation chance', '+10% Secret fish chance'], event: 'Clover Hunt',
  },
}

// The election calendar: week 0 began on Friday 4 December 2026 at 20:00 UTC
// (noon Pacific), and a new mayor takes office every Friday at that time.
const EPOCH_SECONDS = Date.UTC(2026, 11, 4, 20) / 1000
const WEEK_SECONDS = 7 * 86400

// When the current election week ends, in Unix seconds.
export function nextResultTime(nowSeconds: number) {
  const week = Math.floor((nowSeconds - EPOCH_SECONDS) / WEEK_SECONDS)
  return EPOCH_SECONDS + (week + 1) * WEEK_SECONDS
}
