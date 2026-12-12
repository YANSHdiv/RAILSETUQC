import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Download,
  FileText,
  Flame,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
  Train,
  Trash2,
  Wrench,
} from 'lucide-react'
import { BlockRequest, CorridorSection, ExecutiveAnalyticsResponse } from '../types/railsetu'
import { exportRequestsCsv, exportRequestsPdf } from '../utils/exporters'

interface Props {
  selectedZone: string
  requests: BlockRequest[]
  sections: CorridorSection[]
  analytics: ExecutiveAnalyticsResponse | null
  crisIngest: { TMS: number; SMMS: number; TDMS: number; COA: number; syncedAt: string }
  onApprove: (req: BlockRequest) => void
  onOpenRules: (req: BlockRequest) => void
  onOpenModify: (req: BlockRequest) => void
  onReject: (req: BlockRequest) => void
  onCloseBlock: (req: BlockRequest) => void
  onViewMemo: (req: BlockRequest) => void
  onInspectImpact: (req: BlockRequest) => void
  onOpenCpSat: () => void
  onOpenChat: () => void
  onClearAll: () => void
  onResetDemo: () => void
}

export const ControllerDashboard: React.FC<Props> = ({
  selectedZone,
  requests,
  sections,
  analytics,
  crisIngest,
  onApprove,
  onOpenRules,
  onOpenModify,
  onReject,
  onCloseBlock,
  onViewMemo,
  onInspectImpact,
  onOpenCpSat,
  onOpenChat,
  onClearAll,
  onResetDemo,
}) => {
  const [deptTab, setDeptTab] = useState<'ALL' | 'ENG' | 'S&T' | 'TRD'>('ALL')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sectionFilter, setSectionFilter] = useState('ALL')
  const [quickFilter, setQuickFilter] = useState<'NONE' | 'PENDING' | 'APPROVED' | 'CRITICAL' | 'CONFLICT'>('NONE')
  const [conflictPopoverCode, setConflictPopoverCode] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const kpis = useMemo(() => {
    const pending = requests.filter((r) => r.status === 'PENDING').length
    const approved = requests.filter((r) => r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED').length
    const critical = requests.filter((r) => r.urgency === 'CRITICAL' || r.urgency === 'PRIORITY').length
    const conflicts = requests.filter((r) => r.conflict?.hasConflict).length
    const activePax = requests
      .filter((r) => r.status === 'PENDING')
      .reduce((acc, r) => acc + r.passengerDelayMins, 0)
    const activeFrt = requests
      .filter((r) => r.status === 'PENDING')
      .reduce((acc, r) => acc + r.freightDelayMins, 0)
    return { pending, approved, critical, conflicts, activePax, activeFrt }
  }, [requests])

  const sectionOptions = useMemo(() => {
    const codes = new Set<string>(sections.map((s) => s.code))
    requests.forEach((r) => codes.add(r.sectionCode))
    return Array.from(codes).sort()
  }, [sections, requests])

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (deptTab !== 'ALL' && r.department !== deptTab) return false
      if (quickFilter === 'PENDING' && r.status !== 'PENDING') return false
      if (quickFilter === 'APPROVED' && r.status !== 'APPROVED' && r.status !== 'MODIFIED_APPROVED') return false
      if (quickFilter === 'CRITICAL' && r.urgency !== 'CRITICAL' && r.urgency !== 'PRIORITY') return false
      if (quickFilter === 'CONFLICT' && !r.conflict?.hasConflict) return false

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'MODIFIED' && r.status !== 'MODIFIED_APPROVED') return false
        else if (statusFilter === 'COMPLETED' && r.status !== 'CLOSED') return false
        else if (statusFilter !== 'MODIFIED' && statusFilter !== 'COMPLETED' && r.status !== statusFilter) return false
      }
      if (sectionFilter !== 'ALL' && r.sectionCode !== sectionFilter) return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const hit =
          r.requestCode.toLowerCase().includes(q) ||
          r.officerName.toLowerCase().includes(q) ||
          r.sectionCode.toLowerCase().includes(q) ||
          r.kmRange.toLowerCase().includes(q) ||
          r.blockType.toLowerCase().includes(q) ||
          r.justification.toLowerCase().includes(q)
        if (!hit) return false
      }
      return true
    })
  }, [requests, deptTab, quickFilter, statusFilter, sectionFilter, search])

  const firstActionable = useMemo(
    () => requests.find((r) => r.status === 'PENDING') || requests[0] || null,
    [requests]
  )

  const trend = analytics?.savingsTrend ?? []
  const maxTrendVal = Math.max(1, ...trend.map((p) => p.cumulativeHours))

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded bg-purple-100 text-purple-950 text-[10px] font-extrabold tracking-wider">
            MAIN CONTROL · SECTION CONTROLLER CONSOLE
          </span>
          <h2 className="text-lg font-extrabold text-slate-900 mt-1">
            Real-Time Cross-Department Master Sync ({selectedZone} View)
          </h2>
          <p className="text-xs text-slate-500">
            Exclusive Sanction, Time-Trimming, TSR Form T/409 &amp; Google OR-Tools CP-SAT Corridor Bundling
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportRequestsPdf(filtered, `Main Control Schedule (${selectedZone})`)}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
          <button
            onClick={() => exportRequestsCsv(filtered, `controller-${selectedZone}.csv`)}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={onOpenCpSat}
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-700 via-[#000075] to-indigo-900 border border-blue-950 ring-2 ring-amber-400/70 text-white text-xs font-extrabold flex items-center gap-2 shadow-sm hover:brightness-110"
          >
            <Cpu className="w-4 h-4 text-amber-300" />
            Run AI Auto-Planner (CP-SAT)
          </button>
        </div>
      </div>

      {/* Live Ingest Strip */}
      <div className="bg-white rounded-lg border border-slate-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-extrabold text-[#000075] uppercase tracking-wider text-[11px]">Live ingest</span>
          <span className="px-2.5 py-0.5 rounded bg-blue-50 text-blue-900 border border-blue-200 font-semibold">
            TMS · {crisIngest.TMS} records
          </span>
          <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-900 border border-emerald-200 font-semibold">
            SMMS · {crisIngest.SMMS} records
          </span>
          <span className="px-2.5 py-0.5 rounded bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
            TDMS · {crisIngest.TDMS} records
          </span>
          <span className="px-2.5 py-0.5 rounded bg-purple-50 text-purple-900 border border-purple-200 font-semibold">
            COA · {crisIngest.COA} records
          </span>
        </div>
        <span className="text-[11px] font-mono text-slate-500">
          Synced {new Date(crisIngest.syncedAt).toLocaleTimeString('en-IN')}
        </span>
      </div>

      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          onClick={() => setQuickFilter((f) => (f === 'PENDING' ? 'NONE' : 'PENDING'))}
          className={`text-left bg-white rounded-lg border p-4 shadow-sm transition ${
            quickFilter === 'PENDING' ? 'ring-2 ring-amber-500 border-amber-400' : 'border-slate-200 hover:border-amber-300'
          }`}
        >
          <div className="text-xs font-bold text-slate-500">Total Pending Demands</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.pending}</div>
          <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
            Action Needed · Awaiting train path clearance
          </div>
        </button>

        <button
          onClick={() => setQuickFilter((f) => (f === 'APPROVED' ? 'NONE' : 'APPROVED'))}
          className={`text-left bg-white rounded-lg border p-4 shadow-sm transition ${
            quickFilter === 'APPROVED'
              ? 'ring-2 ring-emerald-500 border-emerald-400'
              : 'border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="text-xs font-bold text-slate-500">Approved Blocks Today</div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{kpis.approved}</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            Sanctioned · Full &amp; Modified Corridors Granted
          </div>
        </button>

        <button
          onClick={() => setQuickFilter((f) => (f === 'CRITICAL' ? 'NONE' : 'CRITICAL'))}
          className={`text-left bg-white rounded-lg border p-4 shadow-sm transition ${
            quickFilter === 'CRITICAL' ? 'ring-2 ring-red-500 border-red-400' : 'border-red-200 hover:border-red-300'
          }`}
        >
          <div className="text-xs font-bold text-red-700 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            High Urgency / Critical
          </div>
          <div className="text-2xl font-extrabold text-red-700 mt-1">{kpis.critical}</div>
          <div className="text-[11px] text-red-600 font-semibold mt-0.5">
            Priority · Safety Critical or Urgent Demands
          </div>
        </button>

        <button
          onClick={() => setQuickFilter((f) => (f === 'CONFLICT' ? 'NONE' : 'CONFLICT'))}
          className={`text-left bg-white rounded-lg border p-4 shadow-sm transition ${
            quickFilter === 'CONFLICT'
              ? 'ring-2 ring-orange-500 border-orange-400'
              : 'border-orange-200 hover:border-orange-300'
          }`}
        >
          <div className="text-xs font-bold text-orange-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" />
            Conflict &amp; Overlap Alerts
          </div>
          <div className="text-2xl font-extrabold text-orange-700 mt-1">{kpis.conflicts}</div>
          <div className="text-[11px] text-orange-700 font-semibold mt-0.5">
            Click to Filter · Simultaneous demands on same section/time
          </div>
        </button>
      </div>

      {/* Executive Impact Cockpit (Manual Planning vs RAILSETU) */}
      {analytics && (
        <section className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold text-[#000075]">
                Executive Impact Cockpit (Manual Planning vs RAILSETU)
              </h3>
              <p className="text-xs text-slate-500">Live before-and-after corridor availability &amp; delay gains</p>
            </div>
            {quickFilter !== 'NONE' && (
              <button
                onClick={() => setQuickFilter('NONE')}
                className="px-2.5 py-1 rounded bg-slate-100 text-xs font-bold text-slate-700 hover:bg-slate-200"
              >
                Clear KPI Filter ({quickFilter})
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {[
              analytics.assetAvailability,
              analytics.shadowBlockUtilization,
              analytics.cascadingDelayReduction,
              analytics.monthlyTrackHoursSaved,
            ].map((m) => (
              <div key={m.label} className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="text-[11px] font-bold text-slate-600">{m.label}</div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase text-slate-400 block">Before (Manual)</span>
                    <span className="text-sm font-bold text-slate-500">
                      {m.beforeValue.toFixed(1)}
                      {m.unit}
                    </span>
                  </div>
                  <span className="text-slate-400 font-bold">→</span>
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-emerald-700 block font-bold">After (RAILSETU)</span>
                    <span className="text-lg font-extrabold text-[#000075]">
                      {m.afterValue.toFixed(1)}
                      {m.unit}
                    </span>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">{m.subtitle}</span>
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                    +{m.improvementPct.toFixed(1)}%
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-1">
            <div className="lg:col-span-2 rounded-lg border border-slate-200 p-3.5 bg-white">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-slate-800">
                  Cumulative savings trend (Recovered maintenance hours across the last 30 days)
                </span>
                <span className="font-extrabold text-emerald-700">
                  Month to date: {analytics.monthToDateHoursSaved.toFixed(1)} h
                </span>
              </div>
              <svg viewBox="0 0 420 75" className="w-full h-16">
                <polyline
                  fill="none"
                  stroke="#000075"
                  strokeWidth="2.5"
                  points={trend
                    .map((pt, idx) => {
                      const x = 18 + (idx * 384) / Math.max(1, trend.length - 1)
                      const y = 62 - (pt.cumulativeHours / maxTrendVal) * 48
                      return `${x},${y}`
                    })
                    .join(' ')}
                />
                {trend.map((pt, idx) => {
                  const x = 18 + (idx * 384) / Math.max(1, trend.length - 1)
                  const y = 62 - (pt.cumulativeHours / maxTrendVal) * 48
                  return (
                    <g key={pt.dayLabel}>
                      <circle cx={x} cy={y} r="3.5" fill="#FF9900" stroke="#000075" strokeWidth="1.5" />
                      <text x={x} y="73" fontSize="8" fill="#64748b" textAnchor="middle">
                        {pt.dayLabel}
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="rounded-lg border border-slate-200 p-3.5 bg-slate-50 text-xs space-y-1.5">
              <div className="font-extrabold text-[#000075] mb-1">Executive readout</div>
              <div className="flex justify-between">
                <span className="text-slate-500">Availability:</span>
                <span className="font-bold text-slate-800">{analytics.assetAvailability.afterValue.toFixed(1)}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Bundled workload:</span>
                <span className="font-bold text-slate-800">{analytics.bundledWorkloadSummary}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Delay exposure:</span>
                <span className="font-bold text-slate-800">{analytics.delayExposureSummary}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Capacity recovered:</span>
                <span className="font-bold text-emerald-700">{analytics.capacityRecoveredSummary}</span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Train Movement Impact Simulation & Rules Engine Card */}
      <div className="bg-gradient-to-r from-[#001B44] via-[#000075] to-indigo-950 text-white rounded-xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
              ADMIN EXCLUSIVE
            </span>
            <span className="text-xs font-bold text-blue-200">
              Train Movement Impact Simulation &amp; Rules Engine
            </span>
          </div>
          <div className="text-sm font-extrabold mt-1">
            Active Demand Impact: {kpis.activePax} m Passenger Delay • {kpis.activeFrt} m Freight Detention
          </div>
          <p className="text-[11px] text-blue-200">
            Evaluates passenger (12 mins/hr) &amp; freight (25 mins/hr) cascading disruptions with TSR Form T/409 &amp; CP-SAT bundling
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            disabled={!firstActionable}
            onClick={() => firstActionable && onOpenRules(firstActionable)}
            className="px-3.5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-600 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Open Rules Engine
          </button>
          <button
            onClick={onOpenCpSat}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
          >
            <Cpu className="w-3.5 h-3.5" />
            Launch CP-SAT Engine
          </button>
        </div>
      </div>

      {/* Cross-Department Requests Table & Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Dept Tabs & Toolbar */}
        <div className="px-4 pt-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div className="flex flex-wrap gap-1">
            {(
              [
                ['ALL', 'All Departments'],
                ['ENG', 'Engineering / P-Way'],
                ['S&T', 'S&T / Signalling'],
                ['TRD', 'TRD / 25kV OHE'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => setDeptTab(id)}
                className={`px-3.5 py-2 text-xs font-bold rounded-t-lg border-b-2 transition ${
                  deptTab === id
                    ? 'border-[#000075] text-[#000075] bg-white'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pb-2">
            <button
              onClick={onOpenChat}
              className="px-3 py-1.5 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5 text-amber-300" />
              RailSetu-Saarthi Chat
            </button>
            {requests.length === 0 ? (
              <button
                onClick={onResetDemo}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restore Demo Data
              </button>
            ) : !confirmClear ? (
              <button
                onClick={() => setConfirmClear(true)}
                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All Requests
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-red-50 border border-red-300 px-2.5 py-1 rounded-lg text-xs">
                <span className="font-bold text-red-800">Confirm clear?</span>
                <button
                  onClick={() => {
                    setConfirmClear(false)
                    onClearAll()
                  }}
                  className="px-2 py-0.5 rounded bg-red-600 text-white font-bold"
                >
                  Yes
                </button>
                <button
                  onClick={() => setConfirmClear(false)}
                  className="px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-700 font-bold"
                >
                  No
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Filter Bar */}
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by ID, Officer, Section, KM, Work..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-[#000075]"
            />
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="MODIFIED">Modified</option>
              <option value="REJECTED">Rejected</option>
              <option value="COMPLETED">Closed / Completed</option>
            </select>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-bold text-slate-600">Section / Line:</span>
            <select
              value={sectionFilter}
              onChange={(e) => setSectionFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
            >
              <option value="ALL">All Sections</option>
              {sectionOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            Displaying {filtered.length} of {requests.length}
          </span>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-100 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3">Request ID &amp; Dept</th>
                <th className="py-3 px-3">Section / Stretch</th>
                <th className="py-3 px-3">Line &amp; KM Post</th>
                <th className="py-3 px-3">Block Type &amp; Scope</th>
                <th className="py-3 px-3">Date &amp; Time Window</th>
                <th className="py-3 px-3">Conflict Alert</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Admin Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    No block requests match the selected criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => {
                  const deptBadge =
                    r.department === 'ENG'
                      ? 'bg-blue-100 text-blue-900 border-blue-300'
                      : r.department === 'S&T'
                      ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
                      : 'bg-amber-100 text-amber-900 border-amber-300'
                  const riskBadge =
                    r.mlRiskTier === 'HIGH'
                      ? 'border-orange-300 bg-orange-50 text-orange-800'
                      : r.mlRiskTier === 'MEDIUM'
                      ? 'border-amber-300 bg-amber-50 text-amber-800'
                      : 'border-emerald-300 bg-emerald-50 text-emerald-800'

                  return (
                    <tr key={r.requestCode} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 align-top">
                        <div className="font-mono font-bold text-[#000075]">{r.requestCode}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${deptBadge}`}>
                            {r.department}
                          </span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${riskBadge}`}>
                            ML Risk {r.mlRiskScore.toFixed(1)} {r.mlRiskTier}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-1">By: {r.officerShortName}</div>
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="font-semibold text-slate-900">{r.sectionLabel}</div>
                        <div className="text-[11px] text-slate-500">{r.stationStretch}</div>
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="font-semibold text-slate-800">{r.lineTrack}</div>
                        <div className="text-[11px] text-slate-500">{r.kmRange}</div>
                      </td>

                      <td className="py-3 px-3 align-top max-w-[230px]">
                        <div className="font-semibold text-slate-900">{r.blockType}</div>
                        <div className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{r.justification}</div>
                        {r.machinery.length > 0 && (
                          <div className="text-[10px] text-slate-500 mt-1 flex items-center gap-1">
                            <Wrench className="w-3 h-3 shrink-0" />
                            <span className="truncate">{r.machinery.join(', ')}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{r.proposedDate}</div>
                        <div className="text-[11px] text-slate-700">
                          {r.startTime} - {r.endTime} ({r.requestedDurationMins}m)
                        </div>
                        {r.grantedStartTime && (
                          <div className="text-[11px] font-bold text-emerald-700">
                            Granted: {r.grantedStartTime} - {r.grantedEndTime}
                          </div>
                        )}
                        <button
                          onClick={() => onInspectImpact(r)}
                          className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-100 border border-slate-200 text-[10px] font-bold text-slate-700"
                        >
                          <Train className="w-3 h-3 text-[#000075]" />
                          {r.passengerDelayMins} m P | {r.freightDelayMins} m F
                        </button>
                      </td>

                      <td className="py-3 px-3 align-top relative">
                        {!r.conflict?.hasConflict ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            No Conflict
                          </span>
                        ) : (
                          <div>
                            <button
                              onClick={() =>
                                setConflictPopoverCode((cur) => (cur === r.requestCode ? null : r.requestCode))
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded bg-orange-50 hover:bg-orange-100 text-orange-800 border border-orange-300 text-[11px] font-bold text-left"
                            >
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-orange-600" />
                              Attention: Time &amp; Section Overlap
                            </button>
                            {conflictPopoverCode === r.requestCode && (
                              <div className="absolute z-20 mt-1 w-64 bg-white border border-orange-300 rounded-lg shadow-xl p-3 text-[11px] text-slate-700">
                                <div className="font-extrabold text-orange-800 mb-1">Section &amp; Slot Conflict</div>
                                <p className="leading-relaxed">{r.conflict.tip}</p>
                                <button
                                  onClick={() => setConflictPopoverCode(null)}
                                  className="mt-2 text-[10px] font-bold text-[#000075] underline"
                                >
                                  Close
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold ${
                            r.status === 'APPROVED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : r.status === 'MODIFIED_APPROVED'
                              ? 'bg-blue-50 text-blue-800 border-blue-300'
                              : r.status === 'REJECTED'
                              ? 'bg-red-50 text-red-700 border-red-300'
                              : r.status === 'CLOSED'
                              ? 'bg-teal-50 text-teal-800 border-teal-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {r.statusLabel}
                        </span>
                        {r.bundleId && (
                          <div className="mt-1 px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 font-mono text-[10px]">
                            {r.bundleId}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top text-right">
                        <div className="flex flex-wrap justify-end gap-1">
                          {r.status === 'PENDING' && (
                            <button
                              onClick={() => onApprove(r)}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold"
                            >
                              Approve
                            </button>
                          )}
                          <button
                            onClick={() => onOpenRules(r)}
                            className="px-2 py-1 rounded bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-bold flex items-center gap-1"
                          >
                            <Bot className="w-3 h-3" />
                            Rules Engine
                          </button>
                          {r.status !== 'CLOSED' && r.status !== 'REJECTED' && (
                            <>
                              <button
                                onClick={() => onOpenModify(r)}
                                className="px-2 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold"
                              >
                                Modify &amp; Approve
                              </button>
                              <button
                                onClick={() => onReject(r)}
                                className="px-2 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {(r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED') && (
                            <button
                              onClick={() => onCloseBlock(r)}
                              className="px-2 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold"
                            >
                              Close Block
                            </button>
                          )}
                          <button
                            onClick={() => onViewMemo(r)}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold"
                          >
                            Inspect Official Block Memo
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
