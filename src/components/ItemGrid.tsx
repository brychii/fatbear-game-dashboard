import type { Category, StoreItem } from '../types'

interface Props {
  items: StoreItem[]
  selectedIds: number[]
  onToggle: (robloxId: number) => void
}

// One colour per category, used for the card's top edge and its tag.
const CATEGORY_COLORS: Record<Category, string> = {
  'Season pass': '#a35cf0',
  'Permanent boost': '#f29b1d',
  'Pet slots': '#ef5b8f',
  Currency: '#f2c41d',
  'Loot box': '#3aa7e8',
  'Timed boost': '#35b972',
  Bundle: '#e8603a',
  Utility: '#7b8794',
}

// The store items as cards. Pressing a card's button adds it to the estimate.
export function ItemGrid({ items, selectedIds, onToggle }: Props) {
  if (items.length === 0) {
    return <p className="empty">No items match your filters.</p>
  }

  return (
    <ul className="grid">
      {items.map((item) => {
        const selected = selectedIds.includes(item.robloxId)
        return (
          <li
            key={item.robloxId}
            className={selected ? 'item selected' : 'item'}
            style={{ '--tag': CATEGORY_COLORS[item.category] } as React.CSSProperties}
          >
            {/* Items Roblox lists that we have no artwork for get the game logo. */}
            <img
              className="item-icon"
              src={item.id === 'unknown' ? '/logo.png' : `/icons/${item.id}.png`}
              alt=""
              loading="lazy"
            />
            <div className="item-body">
              <span className="tag">{item.category}</span>
              <h3>{item.name}</h3>
              <p>{item.description}</p>
            </div>
            <div className="item-footer">
              <span className="price">
                <span className="coin" aria-hidden="true" />
                {item.price}
              </span>
              <span className="kind">{item.kind === 'pass' ? 'Game pass' : 'Dev product'}</span>
              <button
                type="button"
                className="add"
                aria-pressed={selected}
                onClick={() => onToggle(item.robloxId)}
              >
                {selected ? 'Added' : 'Add'}
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
