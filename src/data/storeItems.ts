import type { StoreItem } from '../types'

// The store listing for Fat Bear Simulator as last written down by hand.
// The app shows this first, then replaces names and prices with live data from Roblox.
export const storeItems: StoreItem[] = [
  // Game passes: bought once, kept forever (or for a season).
  { id: 'BearPass', robloxId: 2067776390, name: 'Bear Pass - Salmon Season', kind: 'pass', category: 'Season pass', price: 299, description: "Premium track of this season's Bear Pass." },
  { id: 'WinterPass', robloxId: 2110532471, name: 'Winter Pass', kind: 'pass', category: 'Season pass', price: 299, description: 'Premium track of the Winter Pass, with 5 tiers right away.' },
  { id: 'VIP', robloxId: 2070313479, name: 'VIP Bear', kind: 'pass', category: 'Permanent boost', price: 199, description: 'Golden name tag, VIP chat tag, crown hat and +10% coins.' },
  { id: 'DoubleCoins', robloxId: 2069695682, name: '2x Coins', kind: 'pass', category: 'Permanent boost', price: 249, description: '+100% coins every time you sell fish.' },
  { id: 'DoubleLB', robloxId: 2070558268, name: '2x LB', kind: 'pass', category: 'Permanent boost', price: 299, description: '+100% LB from every fish you eat.' },
  { id: 'DoubleLuck', robloxId: 2067434360, name: '2x Luck', kind: 'pass', category: 'Permanent boost', price: 279, description: '+100% rarity luck in the fishing game.' },
  { id: 'PetSlot1', robloxId: 2066618416, name: '+1 Pet Slot', kind: 'pass', category: 'Pet slots', price: 149, description: 'Walk with one more pet at a time.' },
  { id: 'PetSlot2', robloxId: 2071522477, name: '+2 Pet Slots', kind: 'pass', category: 'Pet slots', price: 299, description: 'Walk with two more pets at a time.' },

  // Developer products: can be bought any number of times.
  { id: 'CoinsSmall', robloxId: 3728030054, name: 'Pouch of Coins', kind: 'product', category: 'Currency', price: 49, description: 'About 15 minutes of fishing in your best world.' },
  { id: 'CoinsMedium', robloxId: 3728030096, name: 'Bag of Coins', kind: 'product', category: 'Currency', price: 249, description: 'About 100 minutes of fishing in your best world.' },
  { id: 'CoinsLarge', robloxId: 3728030130, name: 'Chest of Coins', kind: 'product', category: 'Currency', price: 299, description: 'About 110 minutes of fishing in your best world.' },
  { id: 'LegendarySmall', robloxId: 3728030199, name: '5 Legendary Coins', kind: 'product', category: 'Currency', price: 49, description: 'Spend them on 30-minute boosts in the Salmon Shop.' },
  { id: 'LegendaryLarge', robloxId: 3728030235, name: '15 Legendary Coins', kind: 'product', category: 'Currency', price: 129, description: 'Spend them on 30-minute boosts in the Salmon Shop.' },
  { id: 'BonusBox', robloxId: 3728030484, name: 'Extra Bear Box', kind: 'product', category: 'Loot box', price: 49, description: 'Open one more Bear Box (5 reels, normal odds).' },
  { id: 'LegendaryBox', robloxId: 3728030428, name: 'Legendary Bear Box', kind: 'product', category: 'Loot box', price: 129, description: '7 reels with Legendary odds.' },
  { id: 'StreakSaver', robloxId: 3728030549, name: 'Streak Saver', kind: 'product', category: 'Utility', price: 29, description: 'Keeps your Daily Bear Box streak going if you miss a day.' },
  { id: 'StarterPack', robloxId: 3728381205, name: 'Starter Pack', kind: 'product', category: 'Bundle', price: 79, description: 'One time only: coins, Legendary Coins, boxes and a bandana.' },
  { id: 'BoostLuck', robloxId: 3728030603, name: '2x Luck - 30 min', kind: 'product', category: 'Timed boost', price: 29, description: '+100% rarity luck for 30 minutes.' },
  { id: 'BoostLB', robloxId: 3728030672, name: '2x LB - 30 min', kind: 'product', category: 'Timed boost', price: 29, description: '+100% LB from fishing for 30 minutes.' },
  { id: 'BoostRush', robloxId: 3728030741, name: 'Fish Rush - 30 min', kind: 'product', category: 'Timed boost', price: 29, description: '+25% Fish Rush chance for 30 minutes.' },
]
