import { useCallback, useRef, useState } from 'react'
import Tree from 'react-d3-tree'

// ── colour per layer depth ────────────────────────────────────────────────────
const LAYER_BG = {
  0: '#1e3a5f',
  1: '#1e3a5f',
  2: '#1e4d3a',
  3: '#3b2f0e',
  4: '#3b0e0e',
  5: '#2d1b5e',
}
const LAYER_BORDER = {
  0: '#3b82f6',
  1: '#60a5fa',
  2: '#34d399',
  3: '#fbbf24',
  4: '#f87171',
  5: '#a78bfa',
}
function layerBg(d)     { return LAYER_BG[d]     ?? '#1e293b' }
function layerBorder(d) { return LAYER_BORDER[d] ?? '#94a3b8' }

// ── card dimensions ───────────────────────────────────────────────────────────
const CARD_W       = 260
const HEADER_H     = 108
const TXN_H        = 92   // height per transaction row
const CARD_PADDING = 12

function cardHeight(txnCount) {
  return HEADER_H + txnCount * TXN_H + CARD_PADDING
}

// ── styles (inline – works inside SVG foreignObject) ─────────────────────────
const S = {
  card: (depth) => ({
    width: CARD_W,
    background: layerBg(depth),
    border: `1.5px solid ${layerBorder(depth)}`,
    borderRadius: 10,
    fontFamily: 'Inter, system-ui, sans-serif',
    fontSize: 11,
    color: '#e2e8f0',
    overflow: 'hidden',
    boxShadow: `0 0 12px ${layerBorder(depth)}44`,
  }),
  header: (depth) => ({
    background: layerBorder(depth) + '22',
    borderBottom: `1px solid ${layerBorder(depth)}55`,
    padding: '8px 10px 6px',
  }),
  badge: (depth) => ({
    display: 'inline-block',
    background: layerBorder(depth),
    color: '#0f172a',
    borderRadius: 4,
    padding: '1px 6px',
    fontSize: 10,
    fontWeight: 700,
    marginBottom: 5,
  }),
  row: { display: 'flex', justifyContent: 'space-between', marginBottom: 2 },
  label: { color: '#94a3b8', marginRight: 4 },
  value: { fontWeight: 600, textAlign: 'right', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' },
  txnBlock: {
    borderTop: '1px solid #334155',
    padding: '6px 10px',
    background: '#0f172a44',
  },
  txnHeading: { color: '#7dd3fc', fontWeight: 700, marginBottom: 4, fontSize: 10 },
  amount: (depth) => ({ color: layerBorder(depth), fontWeight: 700 }),
}

// ── single node card (rendered via foreignObject) ─────────────────────────────
function NodeCard({ nodeDatum, depth, onClick }) {
  const { name, attributes = {} } = nodeDatum
  const {
    layer        = depth,
    accountNumber = '',
    totalAmount   = '',
    totalRecovered = '0.00',
    transactions  = [],
  } = attributes

  const h = cardHeight(transactions.length || 1)
  const color = layerBorder(depth)

  return (
    <g onClick={() => onClick(nodeDatum, depth)} style={{ cursor: 'pointer' }}>
      {/* invisible hit-area for click */}
      <rect x={-CARD_W / 2 - 4} y={-6} width={CARD_W + 8} height={h + 12}
        fill="transparent" />

      <foreignObject x={-CARD_W / 2} y={0} width={CARD_W} height={h}>
        {/* xmlns required for react-d3-tree SVG foreignObject */}
        <div xmlns="http://www.w3.org/1999/xhtml" style={S.card(depth)}>

          {/* ── header ── */}
          <div style={S.header(depth)}>
            <div style={S.badge(depth)}>
              {depth === 0 ? 'Victim' : `Layer ${layer}`}
            </div>

            {accountNumber && (
              <div style={S.row}>
                <span style={S.label}>Acc No:</span>
                <span style={{ ...S.value, fontSize: 10, letterSpacing: '0.03em' }}>{accountNumber}</span>
              </div>
            )}

            <div style={S.row}>
              <span style={S.label}>Bank:</span>
              <span style={{ ...S.value, color: '#f1f5f9', fontWeight: 700 }}>{name}</span>
            </div>

            <div style={S.row}>
              <span style={S.label}>Total Amount:</span>
              <span style={S.amount(depth)}>₹{totalAmount || '0.00'}</span>
            </div>

            <div style={S.row}>
              <span style={S.label}>Recovered:</span>
              <span style={{ ...S.value, color: '#4ade80' }}>₹{totalRecovered}</span>
            </div>
          </div>

          {/* ── transactions ── */}
          {transactions.length === 0 ? (
            <div style={{ ...S.txnBlock, color: '#475569', fontStyle: 'italic' }}>
              No transactions
            </div>
          ) : (
            transactions.map((txn, i) => (
              <div key={i} style={S.txnBlock}>
                <div style={S.txnHeading}>
                  #{i + 1} Txn ID: {txn.txnId || '—'}
                </div>
                <div style={S.row}>
                  <span style={S.label}>Type:</span>
                  <span style={S.value}>{txn.txnType || '—'}</span>
                </div>
                <div style={S.row}>
                  <span style={S.label}>Amount:</span>
                  <span style={S.amount(depth)}>₹{txn.txnAmount}</span>
                </div>
                <div style={S.row}>
                  <span style={S.label}>Disputed:</span>
                  <span style={{ ...S.value, color: '#fca5a5' }}>₹{txn.disputedAmount}</span>
                </div>
                <div style={{ ...S.row, marginBottom: 0 }}>
                  <span style={S.label}>Date:</span>
                  <span style={{ ...S.value, fontSize: 10 }}>{txn.txnDate || '—'}</span>
                </div>
                {txn.remarks && (
                  <div style={{ marginTop: 3, color: '#94a3b8', fontSize: 10 }}>
                    <span style={S.label}>Remarks:</span> {txn.remarks}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </foreignObject>
    </g>
  )
}

// ── main component ────────────────────────────────────────────────────────────
export default function FraudGraph({ data }) {
  const containerRef = useRef(null)
  const [selected, setSelected]   = useState(null)
  const [translate, setTranslate] = useState({ x: 600, y: 60 })

  const handleClick = useCallback((nodeDatum, depth) => {
    setSelected({ ...nodeDatum, depth })
  }, [])

  const renderNode = useCallback(
    ({ nodeDatum, hierarchyPointNode }) => (
      <NodeCard
        nodeDatum={nodeDatum}
        depth={hierarchyPointNode.depth}
        onClick={handleClick}
      />
    ),
    [handleClick]
  )

  // Center tree after container mounts
  const containerCb = useCallback((el) => {
    containerRef.current = el
    if (el) {
      const { width } = el.getBoundingClientRect()
      setTranslate({ x: width / 2, y: 60 })
    }
  }, [])

  const nodeH = cardHeight(2) + 80   // sized for ~2 txns; tree scrolls for more

  return (
    <div ref={containerCb} className="w-full h-full relative bg-slate-950">
      {/* Legend */}
      <div className="absolute top-3 left-3 z-10 bg-slate-800/80 backdrop-blur rounded-lg px-3 py-2 flex flex-wrap gap-3 text-xs pointer-events-none">
        {Object.entries(LAYER_BORDER).map(([d, color]) => (
          <span key={d} className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ background: color }} />
            {d === '0' ? 'Victim' : `Layer ${d}`}
          </span>
        ))}
      </div>

      <p className="absolute bottom-3 left-3 z-10 text-xs text-slate-500 pointer-events-none">
        Scroll to zoom · Drag to pan · Click card for overlay
      </p>

      <Tree
        data={data}
        orientation="vertical"
        pathFunc="step"
        translate={translate ?? { x: 600, y: 60 }}
        separation={{ siblings: 1.2, nonSiblings: 1.8 }}
        nodeSize={{ x: CARD_W + 40, y: nodeH }}
        renderCustomNodeElement={renderNode}
        zoom={0.55}
        enableLegacyTransitions={false}
        pathClassFunc={() => 'rd3t-link'}
      />

      {/* Selected node overlay */}
      {selected && (
        <div className="absolute top-3 right-3 z-20 bg-slate-800 border border-slate-600 rounded-xl p-4 w-72 shadow-2xl max-h-[80vh] overflow-y-auto">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold px-2 py-0.5 rounded"
              style={{ background: layerBorder(selected.depth) + '33', color: layerBorder(selected.depth) }}>
              {selected.depth === 0 ? 'Victim' : `Layer ${selected.attributes?.layer ?? selected.depth}`}
            </span>
            <button onClick={() => setSelected(null)} className="text-slate-400 hover:text-white text-xl leading-none">×</button>
          </div>

          <p className="font-bold text-white mb-1">{selected.name}</p>
          {selected.attributes?.accountNumber && (
            <p className="text-xs text-slate-400 mb-3 font-mono">{selected.attributes.accountNumber}</p>
          )}

          <div className="space-y-1 text-xs mb-3">
            <div className="flex justify-between">
              <span className="text-slate-400">Total Amount</span>
              <span className="font-bold" style={{ color: layerBorder(selected.depth) }}>
                ₹{selected.attributes?.totalAmount}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Recovered</span>
              <span className="text-green-400">₹{selected.attributes?.totalRecovered}</span>
            </div>
          </div>

          {(selected.attributes?.transactions ?? []).map((txn, i) => (
            <div key={i} className="border-t border-slate-700 pt-2 mt-2 space-y-1 text-xs">
              <p className="text-sky-400 font-bold">#{i + 1} {txn.txnId}</p>
              <div className="flex justify-between"><span className="text-slate-400">Type</span><span>{txn.txnType}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Amount</span>
                <span style={{ color: layerBorder(selected.depth) }}>₹{txn.txnAmount}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Disputed</span>
                <span className="text-red-400">₹{txn.disputedAmount}</span></div>
              <div className="flex justify-between"><span className="text-slate-400">Date</span><span>{txn.txnDate}</span></div>
              {txn.remarks && <p className="text-slate-400 italic">{txn.remarks}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
