import type { TabId } from '../types'

interface Props {
  tab: TabId
  onChange: (tab: TabId) => void
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'live', label: 'Live' },
  { id: 'store', label: 'Store' },
  { id: 'sales', label: 'Sales' },
]

// The row of tabs that switches the lower half of the page.
export function Tabs({ tab, onChange }: Props) {
  return (
    <div className="tabs" role="tablist">
      {TABS.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={tab === option.id}
          className={tab === option.id ? 'tab chosen' : 'tab'}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
