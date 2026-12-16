import { useCountUp } from '../hooks/useCountUp'
import type { StoreItem } from '../types'

interface Props {
  selected: StoreItem[]
  perBuyer: number
  gross: number
  earned: number
  feePercent: number
  buyers: number
  onFeeChange: (value: number) => void
  onBuyersChange: (value: number) => void
  onRemove: (robloxId: number) => void
  onClear: () => void
}

// "What if" calculator: if this many players each bought the chosen items,
// how many Robux would reach the creator after the platform fee?
export function RevenueEstimator(props: Props) {
  const { selected, perBuyer, gross, earned, feePercent, buyers } = props
  const animatedEarned = useCountUp(earned)

  return (
    <section className="panel estimator">
      <h2>Revenue estimate</h2>

      {selected.length === 0 ? (
        <p className="hint">Press Add on any item to start an estimate.</p>
      ) : (
        <ul className="chips">
          {selected.map((item) => (
            <li key={item.robloxId}>
              <img src={item.id === 'unknown' ? '/logo.png' : `/icons/${item.id}.png`} alt="" />
              {item.name}
              <button type="button" aria-label={`Remove ${item.name}`} onClick={() => props.onRemove(item.robloxId)}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="estimator-inputs">
        <label>
          Buyers
          <input
            type="number"
            min={0}
            value={buyers}
            onChange={(event) => props.onBuyersChange(Math.max(0, Number(event.target.value)))}
          />
        </label>
        <label>
          Platform fee (%)
          <input
            type="number"
            min={0}
            max={100}
            value={feePercent}
            onChange={(event) => props.onFeeChange(Math.min(100, Math.max(0, Number(event.target.value))))}
          />
        </label>
      </div>

      <dl className="totals">
        <dt>Spend per buyer</dt>
        <dd>{perBuyer.toLocaleString()} R$</dd>
        <dt>Total spent</dt>
        <dd>{gross.toLocaleString()} R$</dd>
      </dl>

      <div className="earned-box">
        <span>Creator earns</span>
        <strong>{animatedEarned.toLocaleString()} R$</strong>
      </div>

      <button type="button" className="clear" onClick={props.onClear} disabled={selected.length === 0}>
        Clear estimate
      </button>
    </section>
  )
}
