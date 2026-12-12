import React, { useState } from 'react'
import { X, XCircle } from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest } from '../types/railsetu'

interface Props {
  req: BlockRequest
  onClose: () => void
  onRejected: () => void
}

export const RejectModal: React.FC<Props> = ({ req, onClose, onRejected }) => {
  const [reason, setReason] = useState('Regretted due to high-priority passenger corridor congestion in requested window.')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.rejectRequest(req.requestCode, reason)
      onRejected()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-red-700 text-white px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-bold">
            <XCircle className="w-4 h-4" />
            Regret / Reject Block Requisition · {req.requestCode}
          </div>
          <button onClick={onClose} className="text-red-100 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Operational Reason for Rejection</label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 font-bold">
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold"
            >
              {busy ? 'Rejecting...' : 'Confirm Reject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
