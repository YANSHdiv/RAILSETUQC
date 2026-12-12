import React, { useEffect, useState } from 'react'
import { CheckCircle2, Cpu, Sparkles, X } from 'lucide-react'
import { api } from '../api/client'
import { CpSatSolveResponse } from '../types/railsetu'

interface Props {
  selectedZone: string
  onClose: () => void
  onPublished: () => void
}

export const CpSatModal: React.FC<Props> = ({ selectedZone, onClose, onPublished }) => {
  const [alpha, setAlpha] = useState(0.5)
  const [result, setResult] = useState<CpSatSolveResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    api
      .solveCpSat(alpha, selectedZone)
      .then((res) => {
        if (active) setResult(res)
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : 'CP-SAT solver error')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [alpha, selectedZone])

  const handlePublish = async () => {
    setPublishing(true)
    setError('')
    try {
      await api.publishCpSat(alpha, selectedZone)
      onPublished()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to publish optimized schedule')
      setPublishing(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-gradient-to-r from-[#001B44] via-[#000075] to-indigo-950 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" />
              GOOGLE OR-TOOLS CP-SAT 2-PHASE OPTIMIZER
            </div>
            <h3 className="text-base font-extrabold mt-0.5">
              AI Optimization &amp; Integrated Task Bundling Engine
            </h3>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Interactive Slider */}
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
            <div className="flex items-center justify-between font-bold text-slate-800 mb-2">
              <span>Maintenance throughput ↔ Train punctuality</span>
              <span className="font-mono text-[#000075]">α = {alpha.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={alpha}
              onChange={(e) => setAlpha(parseFloat(e.target.value))}
              className="w-full accent-[#000075]"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>0.0 · Maximize Maintenance Throughput</span>
              <span>1.0 · Maximize Train Punctuality</span>
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 font-semibold">{error}</div>}

          {loading ? (
            <div className="py-10 text-center text-slate-500 font-semibold">Running Java CP-SAT Constraint Solver...</div>
          ) : result ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-blue-700">Solver Engine</div>
                  <div className="text-sm font-extrabold text-[#000075] mt-0.5">{result.solverEngine}</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-amber-800">Estimated passenger minutes lost</div>
                  <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                    {result.estimatedPassengerMinutesBefore}m → {result.estimatedPassengerMinutesAfter}m
                  </div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-emerald-800">Delay Saved / Bundles</div>
                  <div className="text-sm font-extrabold text-emerald-700 mt-0.5">
                    {result.passengerMinutesSaved}m saved · {result.bundledGroupCount} bundles
                  </div>
                </div>
              </div>

              {result.proposals.length === 0 ? (
                <div className="py-8 text-center bg-slate-50 border border-dashed border-slate-300 rounded-lg text-slate-500 font-semibold">
                  No pending overlaps or pending demands to optimize.
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="font-bold text-slate-700">{result.summaryMessage}</div>
                  {result.proposals.map((p, i) => (
                    <div key={i} className="border border-slate-200 rounded-lg p-3 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-900 font-extrabold text-[10px]">
                            {p.groupType}
                          </span>
                          <span className="font-mono font-bold text-[#000075]">
                            {p.bundleId || p.requestCodes.join(', ')}
                          </span>
                          <span className="text-slate-500">({p.departments.join(' + ')})</span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                          Slot: {p.recommendedStartTime} - {p.recommendedEndTime} ({p.proposedDate})
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 mt-1.5">
                        Requests: <strong className="font-mono">{p.requestCodes.join(', ')}</strong> · Section: {p.sectionCode} · Pax Delay: {p.passengerMinutesBefore}m → {p.passengerMinutesAfter}m
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">{p.rationale}</div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : null}
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700">
            Cancel / Review Later
          </button>
          {result && result.proposals.length > 0 && (
            <button
              onClick={handlePublish}
              disabled={publishing}
              className="px-4 py-2 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
            >
              {publishing ? <Sparkles className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4 text-amber-300" />}
              {publishing ? 'Publishing Schedule...' : 'Publish AI Master Schedule'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
