import { useState, useCallback } from 'react'
import FileUpload from './components/FileUpload'
import FraudGraph from './components/FraudGraph'
import StatsPanel from './components/StatsPanel'

const API = '/api'

export default function App() {
  const [graphData, setGraphData] = useState(null)
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [filename, setFilename] = useState('')

  const handleUpload = useCallback(async (file) => {
    setLoading(true)
    setError(null)
    setFilename(file.name)

    const formData = new FormData()
    formData.append('file', file)

    try {
      const res = await fetch(`${API}/parse`, { method: 'POST', body: formData })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || res.statusText)
      }
      const data = await res.json()
      setGraphData(data.graph)
      setStats(data.stats)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  const reset = () => {
    setGraphData(null)
    setStats(null)
    setError(null)
    setFilename('')
  }

  return (
    <div className="flex flex-col h-screen bg-slate-900">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-3 bg-slate-800 border-b border-slate-700 shrink-0">
        <div>
          <h1 className="text-lg font-bold text-blue-400 tracking-wide">
            Financial Fraud Analysis Tool
          </h1>
          <p className="text-xs text-slate-400">NCRP Complaint Fund Trace Visualizer</p>
        </div>
        {graphData && (
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400 truncate max-w-xs">{filename}</span>
            <button
              onClick={reset}
              className="text-xs bg-slate-700 hover:bg-slate-600 px-3 py-1.5 rounded transition-colors"
            >
              Upload New
            </button>
          </div>
        )}
      </header>

      {/* Main */}
      <main className="flex-1 flex overflow-hidden">
        {!graphData ? (
          <div className="flex-1 flex items-center justify-center p-8">
            <FileUpload onUpload={handleUpload} loading={loading} error={error} />
          </div>
        ) : (
          <>
            <aside className="w-72 shrink-0 border-r border-slate-700 overflow-y-auto">
              <StatsPanel stats={stats} />
            </aside>
            <div className="flex-1 relative">
              <FraudGraph data={graphData} />
            </div>
          </>
        )}
      </main>
    </div>
  )
}
