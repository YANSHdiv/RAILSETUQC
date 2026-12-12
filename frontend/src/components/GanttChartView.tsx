import React, { useMemo, useState } from 'react'
import { BlockRequest } from '../types/railsetu'

interface Props {
  requests: BlockRequest[]
  onInspectImpact: (req: BlockRequest) => void
}

export const GanttChartView: React.FC<Props> = ({ requests, onInspectImpact }) => {
  const [horizon, setHorizon] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily')
  const [deptFilter, setDeptFilter] = useState('ALL')
  const [anchorDate, setAnchorDate] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [sectionFilter, setSectionFilter] = useState('ALL')
  const [priorityFilter, setPriorityFilter] = useState('ALL')

  const dates = useMemo(() => Array.from(new Set(requests.map((r) => r.proposedDate))).sort(), [requests])
  const sections = useMemo(() => Array.from(new Set(requests.map((r) => r.sectionCode))).sort(), [requests])

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false
      if (horizon === 'Daily' && anchorDate !== 'ALL' && r.proposedDate !== anchorDate) return false
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'MODIFIED' && r.status !== 'MODIFIED_APPROVED') return false
        else if (statusFilter === 'COMPLETED' && r.status !== 'CLOSED') return false
        else if (statusFilter === 'AI_OPTIMIZED' && !r.bundleId) return false
        else if (statusFilter !== 'MODIFIED' && statusFilter !== 'COMPLETED' && statusFilter !== 'AI_OPTIMIZED' && r.status !== statusFilter)
          return false
      }
      if (sectionFilter !== 'ALL' && r.sectionCode !== sectionFilter) return false
      if (priorityFilter !== 'ALL' && r.urgency !== priorityFilter) return false
      return true
    })
  }, [requests, horizon, deptFilter, anchorDate, statusFilter, sectionFilter, priorityFilter])

  const groupedSections = useMemo(() => {
    const map = new Map<string, BlockRequest[]>()
    filtered.forEach((r) => {
      const key = `${r.sectionCode} · ${r.lineTrack}`
      map.set(key, [...(map.get(key) || []), r])
    })
    return Array.from(map.entries())
  }, [filtered])

  const stats = useMemo(() => {
    const visible = filtered.length
    const backlog = filtered.filter((r) => r.status === 'PENDING').length
    const conflicts = filtered.filter((r) => r.conflict?.hasConflict).length
    const totalMins = filtered.reduce((acc, r) => acc + r.effectiveDurationMins, 0)
    const hours = Math.floor(totalMins / 60)
    const mins = totalMins % 60
    const secCount = groupedSections.length
    const capLoad = secCount ? Math.min(100, Math.round((totalMins / (secCount * 1440)) * 400)) : 0
    return { visible, backlog, conflicts, scheduled: `${hours}h ${mins}m`, secCount, capLoad }
  }, [filtered, groupedSections])

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-[#003366]/20 bg-white shadow-sm overflow-hidden">
        {/* Top Navy Header */}
        <div className="bg-[#003366] text-white px-5 py-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-extrabold">Maintenance Planning · Gantt Chart</h2>
              <p className="text-xs text-blue-200">
                24-Hour Track Possession Timeline · Tap any block bar to inspect affected trains
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-[#002244] p-1 border border-blue-800">
              {(['Daily', 'Weekly', 'Monthly'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setHorizon(mode)}
                  className={`px-3 py-1 rounded-md text-xs font-bold transition ${
                    horizon === mode ? 'bg-[#FF9900] text-slate-950' : 'text-blue-200 hover:text-white'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* 6 KPI Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-slate-900">
            <div className="bg-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Visible blocks</div>
              <div className="text-lg font-extrabold">{stats.visible}</div>
            </div>
            <div className="bg-red-50 rounded-lg p-2.5 border border-red-200">
              <div className="text-[10px] font-bold text-red-700 uppercase">Backlog</div>
              <div className="text-lg font-extrabold text-red-700">{stats.backlog}</div>
            </div>
            <div className="bg-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Conflicts</div>
              <div className="text-lg font-extrabold text-orange-700">{stats.conflicts}</div>
            </div>
            <div className="bg-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Scheduled hours</div>
              <div className="text-lg font-extrabold">{stats.scheduled}</div>
            </div>
            <div className="bg-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Sections</div>
              <div className="text-lg font-extrabold">{stats.secCount}</div>
            </div>
            <div className="bg-white rounded-lg p-2.5">
              <div className="text-[10px] font-bold text-slate-500 uppercase">Capacity load</div>
              <div className="text-lg font-extrabold text-[#003366]">{stats.capLoad}%</div>
            </div>
          </div>
        </div>

        {/* 5 Filter Chips */}
        <div className="p-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-3 text-xs">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ALL">All departments</option>
            <option value="ENG">ENG</option>
            <option value="S&T">S&amp;T</option>
            <option value="TRD">TRD</option>
          </select>

          <select
            value={anchorDate}
            onChange={(e) => setAnchorDate(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ALL">All anchor dates</option>
            {dates.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="MODIFIED">Modified approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="COMPLETED">Completed</option>
            <option value="AI_OPTIMIZED">AI optimized</option>
          </select>

          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ALL">All sections</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
          >
            <option value="ALL">All priorities</option>
            <option value="CRITICAL">Safety critical</option>
            <option value="PRIORITY">Urgent</option>
            <option value="ROUTINE">Routine planned</option>
          </select>
        </div>

        {/* 24-Hour Timeline Grid */}
        <div className="overflow-x-auto">
          <div className="min-w-[960px]">
            <div className="grid grid-cols-[200px_1fr] bg-[#003366] text-white text-[10px] font-bold">
              <div className="px-3 py-2 border-r border-blue-800">SECTION / TRACK</div>
              <div className="grid grid-cols-24">
                {Array.from({ length: 24 }).map((_, h) => (
                  <div key={h} className="py-2 text-center border-r border-blue-800/60">
                    {String(h).padStart(2, '0')}:00
                  </div>
                ))}
              </div>
            </div>

            {groupedSections.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">No blocks in the selected Gantt window.</div>
            ) : (
              groupedSections.map(([secKey, items]) => (
                <div key={secKey} className="grid grid-cols-[200px_1fr] border-b border-slate-200 bg-white">
                  <div className="px-3 py-3 border-r border-slate-200 text-xs font-bold text-slate-800 flex items-center">
                    {secKey}
                  </div>
                  <div className="relative h-14 bg-slate-50/40">
                    {/* Hourly vertical grid lines */}
                    <div className="absolute inset-0 grid grid-cols-24 pointer-events-none">
                      {Array.from({ length: 24 }).map((_, h) => (
                        <div key={h} className="border-r border-slate-200/70 h-full" />
                      ))}
                    </div>

                    {items.map((r, idx) => {
                      const sMin = r.grantedStartMinute ?? r.startMinute
                      const dur = r.effectiveDurationMins
                      const leftPct = Math.max(0, (sMin / 1440) * 100)
                      const widthPct = Math.max(4, Math.min(100 - leftPct, (dur / 1440) * 100))
                      const barClass =
                        r.department === 'ENG'
                          ? 'border-amber-600 bg-amber-500 text-slate-950'
                          : r.department === 'S&T'
                          ? 'border-indigo-700 bg-indigo-600 text-white'
                          : 'border-red-700 bg-red-600 text-white'
                      return (
                        <button
                          key={r.requestCode}
                          onClick={() => onInspectImpact(r)}
                          title={`${r.requestCode} (${r.department}) · Tap for train impact`}
                          style={{
                            left: `${leftPct}%`,
                            width: `${widthPct}%`,
                            top: `${6 + (idx % 2) * 22}px`,
                          }}
                          className={`absolute h-5 rounded border px-1.5 text-[10px] font-extrabold truncate shadow-sm hover:brightness-110 transition ${barClass}`}
                        >
                          {r.department} · {r.requestCode} ({r.grantedStartTime || r.startTime}-{r.grantedEndTime || r.endTime})
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
