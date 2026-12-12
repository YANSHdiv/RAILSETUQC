import React, { useState } from 'react'
import { AlertTriangle, CheckSquare, ShieldCheck, X } from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest } from '../types/railsetu'

interface Props {
  req: BlockRequest
  onClose: () => void
  onCompleted: () => void
}

export const SafetyCheckoutModal: React.FC<Props> = ({ req, onClose, onCompleted }) => {
  const [lineCleared, setLineCleared] = useState(false)
  const [toolsRemoved, setToolsRemoved] = useState(false)
  const [powerRestored, setPowerRestored] = useState(false)
  const [remarks, setRemarks] = useState(
    `Track, OHE & S&T assets verified fit for normal speed operation on ${req.sectionCode}. Fit Certificate submitted.`
  )
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const allChecked = lineCleared && toolsRemoved && powerRestored

  const checkAll = () => {
    setLineCleared(true)
    setToolsRemoved(true)
    setPowerRestored(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!allChecked) {
      setError('All 3 mandatory physical safety certifications must be verified.')
      return
    }
    setSubmitting(true)
    setError('')
    try {
      await api.closeBlock(req.requestCode, { lineCleared, toolsRemoved, powerRestored, remarks })
      onCompleted()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Safety checkout failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              FIELD FIT CERTIFICATE &amp; LINE CLEARANCE
            </div>
            <h3 className="text-base font-extrabold">Site Engineer Safety Checkout · {req.requestCode}</h3>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
            <div className="font-bold text-slate-900">
              {req.sectionLabel} · {req.lineTrack} · {req.kmRange}
            </div>
            <div className="text-slate-600 mt-0.5">
              Sanctioned Slot: {req.grantedStartTime || req.startTime} - {req.grantedEndTime || req.endTime}
            </div>
          </div>

          {!req.gsrAuditCompliant && (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 flex items-start gap-2 text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>
                <strong>GSR-PSR-05 Advisory:</strong> Ensure any temporary speed restriction boards are restored or acknowledged in Fit Certificate remarks.
              </span>
            </div>
          )}

          {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-2.5 font-semibold">{error}</div>}

          <div className="flex items-center justify-between">
            <span className="font-extrabold text-slate-800">3 Mandatory Physical Safety Certifications</span>
            <button
              type="button"
              onClick={checkAll}
              className="px-3 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Check All (Field Clear)
            </button>
          </div>

          <div className="space-y-2.5">
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={lineCleared} onChange={(e) => setLineCleared(e.target.checked)} className="mt-0.5" />
              <span className="font-semibold text-slate-800">Track &amp; Line cleared of all maintenance staff.</span>
            </label>
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={toolsRemoved} onChange={(e) => setToolsRemoved(e.target.checked)} className="mt-0.5" />
              <span className="font-semibold text-slate-800">Heavy tools, machinery, and material removed from track gauge.</span>
            </label>
            <label className="flex items-start gap-2.5 p-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input type="checkbox" checked={powerRestored} onChange={(e) => setPowerRestored(e.target.checked)} className="mt-0.5" />
              <span className="font-semibold text-slate-800">OHE Power restored / S&amp;T Signals re-interlocked.</span>
            </label>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Field Remarks / Fit Certificate Declaration *</label>
            <textarea
              required
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!allChecked || submitting}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting ? 'Closing Block...' : 'Sign Off & Close Block'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
