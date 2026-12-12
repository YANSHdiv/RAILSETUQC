import React from 'react'
import { AlertTriangle, CheckCircle2, Download, Printer, ShieldCheck, X } from 'lucide-react'
import { BlockRequest, Role } from '../types/railsetu'
import { exportMemoPdf } from '../utils/exporters'

interface Props {
  req: BlockRequest
  userRole: Role
  onClose: () => void
  onTriggerCloseBlock: (req: BlockRequest) => void
  onTriggerControllerAction: (req: BlockRequest) => void
}

export const OfficialMemoModal: React.FC<Props> = ({
  req,
  userRole,
  onClose,
  onTriggerCloseBlock,
  onTriggerControllerAction,
}) => {
  const canOfficerClose = userRole !== 'CTL' && (req.status === 'APPROVED' || req.status === 'MODIFIED_APPROVED')
  const canCtlAct = userRole === 'CTL' && req.status !== 'CLOSED' && req.status !== 'REJECTED'

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-2 no-print">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              INDIAN RAILWAYS · OFFICIAL BLOCK MEMO
            </div>
            <h3 className="text-base font-extrabold font-mono">MEMO #{req.requestCode}</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportMemoPdf(req)}
              className="px-3 py-1.5 rounded bg-white text-slate-900 text-xs font-bold flex items-center gap-1 hover:bg-slate-100"
            >
              <Download className="w-3.5 h-3.5" />
              Download Block Memo as PDF
            </button>
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 rounded bg-blue-800 text-white text-xs font-bold flex items-center gap-1 hover:bg-blue-700"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Block Memo
            </button>
            <button onClick={onClose} className="text-blue-200 hover:text-white p-1" aria-label="Close">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-bold text-slate-500">Requisition Status</div>
              <div className="text-sm font-extrabold text-[#000075] mt-0.5">
                {req.status === 'MODIFIED_APPROVED' ? 'APPROVED (WITH TIME ADJUSTMENT)' : req.statusLabel.toUpperCase()}
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
              <div className="text-[10px] uppercase font-bold text-slate-500">Priority &amp; ML Risk</div>
              <div className="text-sm font-extrabold text-slate-900 mt-0.5">
                {req.priorityLabel} · {req.mlRiskScore.toFixed(1)} ({req.mlRiskTier})
              </div>
            </div>
          </div>

          {/* G&SR Safety Audit */}
          {!req.gsrAuditCompliant ? (
            <div className="bg-amber-50 border border-amber-300 rounded-lg p-3.5 flex items-start gap-2.5 text-amber-950">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">G&amp;SR Safety Audit: GSR-PSR-05 - Speed Restriction Caution</div>
                <div className="mt-1">
                  <strong>Violation:</strong> The required 30 km/h TSR caution for adjacent tracks is not issued.
                </div>
                <div>
                  <strong>Remediation:</strong> Issue and attach a 30 km/h TSR caution order for adjacent running lines before dispatch.
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-3.5 flex items-start gap-2.5 text-emerald-950">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-extrabold">G&amp;SR Safety Audit: COMPLIANT (GSR-PSR-05)</div>
                <div className="mt-0.5 font-mono">{req.tsrOrder}</div>
              </div>
            </div>
          )}

          {req.bundleId && (
            <div className="bg-indigo-50 border border-indigo-300 rounded-lg p-3.5 text-indigo-950">
              <div className="font-extrabold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-700" />
                Coordinated AI CP-SAT Master Corridor Sanction
              </div>
              <div className="mt-1 font-mono font-bold">
                Bundle: {req.bundleId} · Departments: {req.collabDepartments.join(' + ')}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border border-slate-200 rounded-lg p-3.5">
            <div>
              <span className="text-slate-500 block">Originating Dept</span>
              <span className="font-bold text-slate-900">{req.department}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Submitting Officer</span>
              <span className="font-bold text-slate-900">
                {req.officerName} ({req.officerCode})
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Track &amp; Section Geometry</span>
              <span className="font-bold text-slate-900">
                {req.sectionLabel} · {req.lineTrack} · {req.kmRange}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Deployed Plant / Machinery</span>
              <span className="font-bold text-slate-900">{req.machinery.join(', ') || 'Standard Gang'}</span>
            </div>
            <div>
              <span className="text-slate-500 block">Requested Schedule</span>
              <span className="font-bold text-slate-900">
                {req.proposedDate} · {req.startTime} - {req.endTime} ({req.requestedDurationMins} mins)
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">Approved Control Schedule</span>
              <span className="font-bold text-emerald-700">
                {req.grantedStartTime ? `${req.grantedStartTime} - ${req.grantedEndTime}` : 'Pending Section Controller'}
              </span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-lg p-3.5">
            <div className="text-slate-500 font-bold mb-1">Technical Description &amp; Justification</div>
            <p className="text-slate-800 leading-relaxed">{req.justification}</p>
            {req.modificationReason && (
              <div className="mt-2 pt-2 border-t border-slate-200 text-slate-700">
                <strong>Control Remarks:</strong> {req.modificationReason}
              </div>
            )}
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3.5 flex items-center justify-between">
            <span className="font-bold text-[#000075]">Train Movement Impact Simulation</span>
            <span className="font-extrabold text-slate-900">
              {req.passengerDelayMins} mins Passenger Delay | {req.freightDelayMins} mins Freight Detention
            </span>
          </div>
        </div>

        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 no-print">
          <button onClick={onClose} className="px-3.5 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700">
            Close
          </button>
          <button
            onClick={() => exportMemoPdf(req)}
            className="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold"
          >
            Download PDF Memo
          </button>
          {canOfficerClose && (
            <button
              onClick={() => {
                onClose()
                onTriggerCloseBlock(req)
              }}
              className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
            >
              Site Engineer Safety Clearance / Close Block
            </button>
          )}
          {canCtlAct && (
            <button
              onClick={() => {
                onClose()
                onTriggerControllerAction(req)
              }}
              className="px-4 py-2 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold"
            >
              Take Section Controller Action (Sanction / Reject)
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
