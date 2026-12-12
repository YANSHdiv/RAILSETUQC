import React from 'react'
import { CheckCircle2, Link2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { ChainVerificationResult, LedgerEntry } from '../types/railsetu'

interface Props {
  entries: LedgerEntry[]
  verification: ChainVerificationResult | null
  onVerify: () => void
}

export const IntegrityLedgerView: React.FC<Props> = ({ entries, verification, onVerify }) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="bg-[#001B44] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <Link2 className="w-4 h-4 text-amber-300" />
            Integrity Ledger
          </h2>
          <p className="text-xs text-blue-200">Append-only cryptographic SHA-256 lifecycle record</p>
        </div>
        <button
          onClick={onVerify}
          className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
        >
          <ShieldCheck className="w-4 h-4" />
          Verify chain
        </button>
      </div>

      {verification && (
        <div
          className={`px-5 py-3 border-b text-xs font-bold flex items-center gap-2 ${
            verification.valid
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          {verification.valid ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{verification.message}</span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-100 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200">
              <th className="py-3 px-4">Sequence (#)</th>
              <th className="py-3 px-4">Event</th>
              <th className="py-3 px-4">Block ID</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4">Officer</th>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">Payload Hash</th>
              <th className="py-3 px-4">Previous Hash</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {entries.map((e) => (
              <tr key={e.sequenceNo} className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-mono font-bold text-slate-900">#{e.sequenceNo}</td>
                <td className="py-2.5 px-4">
                  <span className="px-2 py-0.5 rounded bg-blue-50 text-[#000075] border border-blue-200 font-mono text-[10px] font-bold">
                    {e.eventType}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-mono font-bold text-slate-800">{e.blockId}</td>
                <td className="py-2.5 px-4 font-bold">{e.department}</td>
                <td className="py-2.5 px-4 text-slate-700">{e.officerName}</td>
                <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                  {new Date(e.eventTimestamp).toLocaleString('en-IN')}
                </td>
                <td className="py-2.5 px-4 font-mono text-[11px] text-slate-600 max-w-[140px] truncate" title={e.payloadHash}>
                  {e.payloadHash}
                </td>
                <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400 max-w-[140px] truncate" title={e.previousHash}>
                  {e.previousHash}
                </td>
                <td className="py-2.5 px-4">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-bold">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
