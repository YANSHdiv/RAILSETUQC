import React, { useMemo, useState } from 'react'
import { Bot, CheckCircle2, Layers, Moon, ShieldAlert, X } from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest } from '../types/railsetu'

interface Props {
  req: BlockRequest
  allRequests: BlockRequest[]
  onClose: () => void
  onUpdated: () => void
}

export const RulesEngineModal: React.FC<Props> = ({ req, allRequests, onClose, onUpdated }) => {
  const [speedLimit, setSpeedLimit] = useState<30 | 20>(30)
  const [tsrText, setTsrText] = useState(
    req.tsrOrder ||
      `TSR #409/${req.zoneCode}: Impose 30 KMPH caution order on adjacent running line at ${req.sectionCode} (${req.kmRange}) during maintenance possession.`
  )
  const compatibleCandidates = useMemo(
    () =>
      allRequests.filter(
        (other) =>
          other.requestCode !== req.requestCode &&
          other.department !== req.department &&
          other.status !== 'CLOSED' &&
          other.status !== 'REJECTED'
      ),
    [allRequests, req]
  )
  const [bundleTarget, setBundleTarget] = useState<string>(compatibleCandidates[0]?.requestCode || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const handleSpeedChange = (kmph: 30 | 20) => {
    setSpeedLimit(kmph)
    setTsrText(
      `TSR #409/${req.zoneCode}: Impose ${kmph} KMPH ${kmph === 30 ? 'Standard' : 'Deep Caution'} speed restriction on adjacent running line at ${req.sectionCode} (${req.kmRange}).`
    )
  }

  const applyNightShift = async () => {
    setBusy(true)
    setError('')
    try {
      await api.modifyRequest(req.requestCode, {
        startTime: '01:00',
        endTime: '04:00',
        tsrOrder: tsrText,
        modificationReason: 'AI Co-Pilot Recommended Night Shift (01:00 - 04:00 hrs) for minimal passenger disruption.',
      })
      onUpdated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to shift window')
      setBusy(false)
    }
  }

  const applyTsr = async () => {
    setBusy(true)
    setError('')
    try {
      await api.updateTsr(req.requestCode, tsrText, speedLimit)
      onUpdated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update TSR')
      setBusy(false)
    }
  }

  const applyBundle = async () => {
    if (!bundleTarget) return
    setBusy(true)
    setError('')
    try {
      await api.bundleRequests(req.requestCode, bundleTarget)
      onUpdated()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Smart bundling failed')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
              <Bot className="w-3.5 h-3.5" />
              AI CO-PILOT DECISION DESK &amp; TRAIN SIMULATION
            </div>
            <h3 className="text-base font-extrabold mt-0.5">
              Rules Engine · {req.requestCode} ({req.sectionCode})
            </h3>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {/* Live Simulation Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-extrabold text-[#000075]">Live Train Movement Impact Simulation</div>
              <div className="text-slate-600">
                Passenger: (Duration × 12 mins/hr) · Freight: (Duration × 25 mins/hr)
              </div>
            </div>
            <div className="font-extrabold text-slate-900">
              {req.passengerDelayMins}m Passenger · {req.freightDelayMins}m Freight
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 font-semibold">{error}</div>}

          {/* 1. Night Shift */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
                <Moon className="w-4 h-4 text-indigo-700" />
                1. Reschedule to Night Shift (01:00 - 04:00 hrs)
              </div>
              <button
                disabled={busy}
                onClick={applyNightShift}
                className="px-3 py-1.5 rounded-lg bg-[#000075] hover:bg-blue-950 text-white font-bold disabled:opacity-50"
              >
                Apply Recommended Shift
              </button>
            </div>
            <p className="text-slate-600">
              Moves block inside standard nocturnal maintenance corridor, avoiding peak Rajdhani/MEMU commuter paths.
            </p>
          </div>

          {/* 2. Form T/409 TSR */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              2. Auto-generate TSR (Temporary Speed Restriction Form T/409)
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="tsrSpeed"
                  checked={speedLimit === 30}
                  onChange={() => handleSpeedChange(30)}
                />
                30 KMPH (Standard TSR)
              </label>
              <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                <input
                  type="radio"
                  name="tsrSpeed"
                  checked={speedLimit === 20}
                  onChange={() => handleSpeedChange(20)}
                />
                20 KMPH (Deep Caution)
              </label>
            </div>
            <textarea
              rows={2}
              value={tsrText}
              onChange={(e) => setTsrText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono"
            />
            <div className="flex justify-end">
              <button
                disabled={busy}
                onClick={applyTsr}
                className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Update TSR Order
              </button>
            </div>
          </div>

          {/* 3. Smart Bundling */}
          <div className="border border-slate-200 rounded-lg p-4 space-y-3">
            <div className="font-extrabold text-slate-900 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-emerald-700" />
              3. Smart Bundling (Combine with S&amp;T / TRD / Engineering)
            </div>
            {compatibleCandidates.length === 0 ? (
              <div className="text-slate-500">No compatible cross-department requests available to pair.</div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={bundleTarget}
                  onChange={(e) => setBundleTarget(e.target.value)}
                  className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                >
                  {compatibleCandidates.map((c) => (
                    <option key={c.requestCode} value={c.requestCode}>
                      {c.requestCode} ({c.department} · {c.sectionCode} · {c.proposedDate} {c.startTime}-{c.endTime})
                    </option>
                  ))}
                </select>
                <button
                  disabled={busy}
                  onClick={applyBundle}
                  className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold disabled:opacity-50"
                >
                  Bundle &amp; Approve Both
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700">
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
