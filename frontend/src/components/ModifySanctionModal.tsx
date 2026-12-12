import React, { useMemo, useState } from 'react'
import { Bot, Clock, ShieldAlert, X } from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest } from '../types/railsetu'

interface Props {
  req: BlockRequest
  onClose: () => void
  onSaved: () => void
}

export const ModifySanctionModal: React.FC<Props> = ({ req, onClose, onSaved }) => {
  const [startTime, setStartTime] = useState(req.grantedStartTime || req.startTime)
  const [endTime, setEndTime] = useState(req.grantedEndTime || req.endTime)
  const [tsrOrder, setTsrOrder] = useState(req.tsrOrder || '')
  const [reason, setReason] = useState(req.modificationReason || '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const calc = useMemo(() => {
    const [sh, sm] = startTime.split(':').map(Number)
    const [eh, em] = endTime.split(':').map(Number)
    if ([sh, sm, eh, em].some(Number.isNaN)) return { text: 'Invalid', pax: 0, frt: 0 }
    let mins = eh * 60 + em - (sh * 60 + sm)
    if (mins <= 0) mins += 1440
    return {
      text: `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, '0')}m (${mins} mins)`,
      pax: Math.round((mins / 60) * 12),
      frt: Math.round((mins / 60) * 25),
    }
  }, [startTime, endTime])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!reason.trim()) {
      setError('Modification Reason & Operating Condition is mandatory.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await api.modifyRequest(req.requestCode, {
        startTime,
        endTime,
        tsrOrder: tsrOrder.trim() || undefined,
        modificationReason: reason.trim(),
      })
      onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Modification failed')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              SECTION CONTROLLER TIME-TRIMMING &amp; SANCTION
            </div>
            <h3 className="text-base font-extrabold">Modify &amp; Sanction Block Window · {req.requestCode}</h3>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
            <span className="font-bold text-slate-600">Originally Demanded Window:</span>
            <span className="font-mono font-extrabold text-slate-900">
              {req.proposedDate} · {req.startTime} - {req.endTime} ({req.requestedDurationMins}m)
            </span>
          </div>

          {/* AI Co-Pilot Quick Directives */}
          <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 space-y-2">
            <div className="font-extrabold text-indigo-950 flex items-center gap-1.5">
              <Bot className="w-4 h-4 text-indigo-700" />
              AI Co-Pilot Quick Directives
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setStartTime('01:00')
                  setEndTime('04:00')
                  if (!reason) setReason('Shifted to nocturnal maintenance corridor (01:00 - 04:00) to avoid passenger disruption.')
                }}
                className="px-2.5 py-1.5 rounded bg-indigo-700 hover:bg-indigo-800 text-white font-bold text-[11px]"
              >
                Reschedule to Night Shift (01:00 - 04:00)
              </button>
              <button
                type="button"
                onClick={() =>
                  setTsrOrder(`TSR #409/${req.zoneCode}: Impose 30 KMPH caution order on adjacent line at ${req.sectionCode}.`)
                }
                className="px-2.5 py-1.5 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px]"
              >
                Auto-generate TSR 30 KMPH
              </button>
            </div>
          </div>

          {error && <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-2.5 font-semibold">{error}</div>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Approved Start Time (24h) *</label>
              <input
                type="time"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Approved End Time (24h) *</label>
              <input
                type="time"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
              <div className="text-[10px] font-bold uppercase text-blue-700 flex items-center gap-1">
                <Clock className="w-3 h-3" /> Allocated Duration
              </div>
              <div className="font-extrabold text-[#000075]">{calc.text}</div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
            <span className="font-bold text-slate-700">Live Train Movement Impact Simulation:</span>
            <span className="font-extrabold text-slate-900">
              {calc.pax} m Passenger | {calc.frt} m Freight
            </span>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              Caution Order / Speed Restriction (Form T/409 - Optional)
            </label>
            <input
              type="text"
              value={tsrOrder}
              onChange={(e) => setTsrOrder(e.target.value)}
              placeholder="e.g. TSR #409/NR: 30 KMPH caution adjacent running track"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Modification Reason &amp; Operating Condition *</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="State corridor path adjustment reason and operating constraints..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 font-bold text-slate-700">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold disabled:opacity-50"
            >
              {busy ? 'Sanctioning...' : 'Sanction Modified Block'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
