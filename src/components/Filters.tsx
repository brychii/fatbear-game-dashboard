import type { ItemKind, SortKey } from '../types'

interface Props {
  search: string
  kind: ItemKind | 'all'
  sort: SortKey
  onSearchChange: (value: string) => void
  onKindChange: (value: ItemKind | 'all') => void
  onSortChange: (value: SortKey) => void
}

// Controlled inputs: this component holds no state of its own.
// It shows the values it is given and reports changes to its parent.
export function Filters({ search, kind, sort, onSearchChange, onKindChange, onSortChange }: Props) {
  return (
    <section className="filters">
      <label>
        Search
        <input
          type="search"
          value={search}
          placeholder="Name or description"
          onChange={(event) => onSearchChange(event.target.value)}
        />
      </label>

      <label>
        Type
        <select value={kind} onChange={(event) => onKindChange(event.target.value as ItemKind | 'all')}>
          <option value="all">All</option>
          <option value="pass">Game passes</option>
          <option value="product">Developer products</option>
        </select>
      </label>

      <label>
        Sort by
        <select value={sort} onChange={(event) => onSortChange(event.target.value as SortKey)}>
          <option value="price-desc">Price, high to low</option>
          <option value="price-asc">Price, low to high</option>
          <option value="name">Name</option>
        </select>
      </label>
    </section>
  )
}
