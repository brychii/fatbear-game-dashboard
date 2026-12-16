// 1234 -> "1,234", 5600000 -> "5.6M", 91000000000 -> "91B": big numbers stay readable.
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

export function bigNumber(value: number) {
  return value >= 1_000_000 ? compact.format(value) : Math.round(value).toLocaleString()
}
