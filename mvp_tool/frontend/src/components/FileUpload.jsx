import { useCallback, useState } from 'react'

export default function FileUpload({ onUpload, loading, error }) {
  const [dragging, setDragging] = useState(false)

  const handleFile = useCallback(
    (file) => {
      if (file) onUpload(file)
    },
    [onUpload]
  )

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const onInputChange = (e) => {
    const file = e.target.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="w-full max-w-lg">
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={`
          relative border-2 border-dashed rounded-xl p-12 text-center transition-colors cursor-pointer
          ${dragging ? 'border-blue-400 bg-blue-900/20' : 'border-slate-600 hover:border-slate-400'}
          ${loading ? 'opacity-60 pointer-events-none' : ''}
        `}
        onClick={() => document.getElementById('file-input').click()}
      >
        <input
          id="file-input"
          type="file"
          accept=".html,.htm"
          className="hidden"
          onChange={onInputChange}
        />

        {loading ? (
          <div className="flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <p className="text-slate-300 font-medium">Parsing complaint report...</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-700 flex items-center justify-center">
              <svg className="w-8 h-8 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                  d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div>
              <p className="text-slate-200 font-semibold text-lg">
                Drop NCRP Complaint HTML here
              </p>
              <p className="text-slate-400 text-sm mt-1">or click to browse</p>
            </div>
            <p className="text-xs text-slate-500">Supports: .html files (pdf2htmlEX output)</p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-900/40 border border-red-600 rounded-lg text-sm text-red-300">
          {error}
        </div>
      )}
    </div>
  )
}
