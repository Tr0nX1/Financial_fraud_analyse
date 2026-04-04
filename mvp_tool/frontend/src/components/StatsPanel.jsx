const LAYER_COLORS = [
  'bg-blue-500',
  'bg-purple-500',
  'bg-green-500',
  'bg-yellow-500',
  'bg-red-500',
  'bg-pink-500',
  'bg-indigo-500',
  'bg-orange-500',
]

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-slate-800 rounded-lg p-4">
      <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  )
}

export default function StatsPanel({ stats }) {
  if (!stats) {
    return (
      <div className="p-4 text-slate-500 text-sm">No stats available.</div>
    )
  }

  const { total_transactions, total_layers, unique_banks, total_amount, transactions_per_layer } = stats

  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(total_amount)

  const maxLayerCount = Math.max(...Object.values(transactions_per_layer || {}), 1)

  return (
    <div className="p-4 flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
        Case Summary
      </h2>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Transactions" value={total_transactions} />
        <StatCard label="Layers" value={total_layers} />
        <StatCard label="Banks" value={unique_banks} />
        <StatCard label="Total Amount" value={formattedAmount} sub="disputed" />
      </div>

      {transactions_per_layer && Object.keys(transactions_per_layer).length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
            Transactions per Layer
          </h3>
          <div className="flex flex-col gap-2">
            {Object.entries(transactions_per_layer).map(([layer, count], idx) => (
              <div key={layer} className="flex items-center gap-2">
                <span className="text-xs text-slate-400 w-14 shrink-0">Layer {layer}</span>
                <div className="flex-1 bg-slate-700 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${LAYER_COLORS[idx % LAYER_COLORS.length]}`}
                    style={{ width: `${(count / maxLayerCount) * 100}%` }}
                  />
                </div>
                <span className="text-xs text-slate-300 w-6 text-right shrink-0">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
