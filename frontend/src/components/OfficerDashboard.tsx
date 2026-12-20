import React, { useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  PlusCircle,
  Search,
  Train,
  Wrench,
  XCircle,
} from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest, CorridorSection, DefectRecord, Urgency, UserInfo } from '../types/railsetu'
import { exportRequestsCsv, exportRequestsPdf } from '../utils/exporters'

interface Props {
  user: UserInfo
  selectedZone: string
  requests: BlockRequest[]
  sections: CorridorSection[]
  defects: DefectRecord[]
  onRefresh: () => void
  onViewMemo: (req: BlockRequest) => void
  onCloseBlock: (req: BlockRequest) => void
  onInspectImpact: (req: BlockRequest) => void
}

const BLOCK_TYPES = [
  'Track Maintenance (Tamping, BCM, Deep Screening)',
  'OHE Maintenance (25kV Overhead Wire, Insulators)',
  'Signal Interlocking (Point Machines, Axle Counters)',
  'Bridge Repair & Structural Engineering',
  'Level Crossing Gate Interlocking',
  'Turnout & Diamond Crossing Overhaul',
]

const MACHINERY_PILLS = [
  'BCM (Ballast Cleaning Machine)',
  'Tower Wagon (8-Wheeler RU)',
  'Unimat (Turnout Tamper)',
  'Rail Crane (140T Heavy Lift)',
  'CSM (Continuous Tamping Machine)',
  'DGS (Dynamic Track Stabilizer)',
  'Point Motor Test Console',
  'Rail Grinding Machine (RGM)',
  'OHE Ladder Gang & Earthing Rods',
]

const DEPT_TITLES: Record<string, { console: string; name: string }> = {
  ENG: { console: 'ENG DEPARTMENT CONSOLE', name: 'Civil Engineering (P-Way)' },
  'S&T': { console: 'S&T DEPARTMENT CONSOLE', name: 'Signal & Telecommunication' },
  TRD: { console: 'TRD DEPARTMENT CONSOLE', name: 'Traction Distribution (TRD)' },
}

export const OfficerDashboard: React.FC<Props> = ({
  user,
  selectedZone,
  requests,
  sections,
  defects,
  onRefresh,
  onViewMemo,
  onCloseBlock,
  onInspectImpact,
}) => {
  const [subTab, setSubTab] = useState<'list' | 'form'>('list')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [urgencyFilter, setUrgencyFilter] = useState('ALL')

  // Form state
  const [defectCode, setDefectCode] = useState('')
  const [sectionCode, setSectionCode] = useState('')
  const [customSection, setCustomSection] = useState('')
  const [stationStretch, setStationStretch] = useState('')
  const [lineTrack, setLineTrack] = useState('Main Line')
  const [kmRange, setKmRange] = useState('')
  const [blockType, setBlockType] = useState(BLOCK_TYPES[0])
  const [proposedDate, setProposedDate] = useState('2026-09-26')
  const [startTime, setStartTime] = useState('01:30')
  const [endTime, setEndTime] = useState('04:30')
  const [urgency, setUrgency] = useState<Urgency>('ROUTINE')
  const [selectedMachinery, setSelectedMachinery] = useState<string[]>(['BCM (Ballast Cleaning Machine)'])
  const [extraMachinery, setExtraMachinery] = useState('')
  const [justification, setJustification] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [formSuccess, setFormSuccess] = useState('')

  const meta = DEPT_TITLES[user.department] || DEPT_TITLES.ENG

  const kpis = useMemo(() => {
    const total = requests.length
    const pending = requests.filter((r) => r.status === 'PENDING').length
    const approved = requests.filter((r) => r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED').length
    const rejected = requests.filter((r) => r.status === 'REJECTED').length
    return { total, pending, approved, rejected }
  }, [requests])

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'MODIFIED' && r.status !== 'MODIFIED_APPROVED') return false
        else if (statusFilter !== 'MODIFIED' && r.status !== statusFilter) return false
      }
      if (urgencyFilter !== 'ALL' && r.urgency !== urgencyFilter) return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        const match =
          r.requestCode.toLowerCase().includes(q) ||
          r.sectionCode.toLowerCase().includes(q) ||
          r.sectionLabel.toLowerCase().includes(q) ||
          r.blockType.toLowerCase().includes(q) ||
          r.justification.toLowerCase().includes(q)
        if (!match) return false
      }
      return true
    })
  }, [requests, statusFilter, urgencyFilter, search])

  const zoneSections = useMemo(() => {
    if (selectedZone === 'ALL') return sections
    return sections.filter((s) => s.zoneCode === selectedZone)
  }, [sections, selectedZone])

  const zoneDefects = useMemo(() => {
    const scoped = selectedZone === 'ALL' ? defects : defects.filter((d) => d.zoneCode === selectedZone)
    return scoped.slice(0, 185)
  }, [defects, selectedZone])

  const durationText = useMemo(() => {
    const [sh, sm] = startTime.split(':').map(Number)
    const [eh, em] = endTime.split(':').map(Number)
    if ([sh, sm, eh, em].some(Number.isNaN)) return 'Invalid time'
    let mins = eh * 60 + em - (sh * 60 + sm)
    if (mins <= 0) mins += 1440
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return `${h} Hours ${String(m).padStart(2, '0')} Minutes (${mins} mins)`
  }, [startTime, endTime])

  const handleDefectChange = (code: string) => {
    setDefectCode(code)
    if (!code) return
    const d = defects.find((x) => x.defectCode === code)
    if (!d) return
    if (zoneSections.some((s) => s.code === d.sectionCode)) {
      setSectionCode(d.sectionCode)
    } else {
      setSectionCode('CUSTOM')
      setCustomSection(d.sectionCode)
    }
    setUrgency(d.riskScore >= 75 ? 'CRITICAL' : d.riskScore >= 55 ? 'PRIORITY' : 'ROUTINE')
    setJustification(d.description)
  }

  const toggleMachinery = (pill: string) => {
    setSelectedMachinery((prev) => (prev.includes(pill) ? prev.filter((p) => p !== pill) : [...prev, pill]))
  }

  const resetForm = () => {
    setDefectCode('')
    setSectionCode(zoneSections[0]?.code || 'CUSTOM')
    setCustomSection('')
    setStationStretch('')
    setLineTrack('Main Line')
    setKmRange('')
    setBlockType(BLOCK_TYPES[0])
    setProposedDate('2026-09-26')
    setStartTime('01:30')
    setEndTime('04:30')
    setUrgency('ROUTINE')
    setSelectedMachinery(['BCM (Ballast Cleaning Machine)'])
    setExtraMachinery('')
    setJustification('')
    setFormError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    setFormSuccess('')

    const resolvedSection = sectionCode && sectionCode !== 'CUSTOM' ? sectionCode : customSection.trim()
    if (!resolvedSection) {
      setFormError('Please select a Railway Section or enter a custom section code.')
      return
    }
    const machinery = [
      ...selectedMachinery,
      ...extraMachinery
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    ]
    if (machinery.length === 0) {
      setFormError('Select at least one machinery/equipment item.')
      return
    }
    const selectedSectionObj = zoneSections.find((s) => s.code === resolvedSection)
    const resolvedZone =
      selectedZone === 'ALL' ? (selectedSectionObj?.zoneCode ?? 'NR') : selectedZone
    setSubmitting(true)
    try {
      const created = await api.createRequest({
        defectCode: defectCode || undefined,
        zoneCode: resolvedZone,
        sectionCode: resolvedSection,
        customSectionLabel: sectionCode === 'CUSTOM' ? `${resolvedSection} Demonstration Corridor` : undefined,
        stationStretch: stationStretch || undefined,
        lineTrack,
        kmRange: kmRange || undefined,
        blockType,
        proposedDate,
        startTime,
        endTime,
        urgency,
        machinery,
        justification,
      })
      setFormSuccess(`Requisition ${created.requestCode} submitted and synced to Main Control!`)
      resetForm()
      setSubTab('list')
      onRefresh()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Submission failed')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Console Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-block px-2.5 py-0.5 rounded bg-blue-100 text-[#000075] text-[10px] font-extrabold tracking-wider">
            {meta.console}
          </span>
          <h2 className="text-lg font-extrabold text-slate-900 mt-1">{meta.name}</h2>
          <p className="text-xs text-slate-500">
            Departmentally isolated requisition console · Strictly zero self-approval authority (Railway Board Rule)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => exportRequestsPdf(filteredRequests, `${user.department} Department Demands`)}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export PDF
          </button>
          <button
            onClick={() => exportRequestsCsv(filteredRequests, `${user.department}-demands.csv`)}
            className="px-3 py-2 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => {
              if (!sectionCode) setSectionCode(zoneSections[0]?.code || 'CUSTOM')
              setSubTab('form')
            }}
            className="px-4 py-2 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            <PlusCircle className="w-4 h-4 text-amber-300" />
            Submit New Block Request
          </button>
        </div>
      </div>

      {formSuccess && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-lg px-4 py-2.5 text-xs font-semibold flex items-center justify-between">
          <span>{formSuccess}</span>
          <button onClick={() => setFormSuccess('')} className="text-emerald-700 underline">
            Dismiss
          </button>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-slate-500">Total Department Demands</div>
          <div className="text-2xl font-extrabold text-slate-900 mt-1">{kpis.total}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Visible in {selectedZone} view</div>
        </div>
        <div className="bg-white rounded-lg border border-amber-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Pending Control Review
          </div>
          <div className="text-2xl font-extrabold text-amber-700 mt-1">{kpis.pending}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Awaiting DOM path clearance</div>
        </div>
        <div className="bg-white rounded-lg border border-emerald-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-emerald-700 flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Sanctioned / Approved
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1">{kpis.approved}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Ready for field execution</div>
        </div>
        <div className="bg-white rounded-lg border border-red-200 p-4 shadow-sm">
          <div className="text-xs font-bold text-red-700 flex items-center gap-1.5">
            <XCircle className="w-3.5 h-3.5" />
            Regret / Rejected
          </div>
          <div className="text-2xl font-extrabold text-red-700 mt-1">{kpis.rejected}</div>
          <div className="text-[11px] text-slate-500 mt-0.5">Requires slot re-submission</div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setSubTab('list')}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            subTab === 'list' ? 'border-[#000075] text-[#000075]' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          My Department Demands ({requests.length})
        </button>
        <button
          onClick={() => {
            if (!sectionCode) setSectionCode(zoneSections[0]?.code || 'CUSTOM')
            setSubTab('form')
          }}
          className={`px-4 py-2.5 text-xs font-bold border-b-2 transition ${
            subTab === 'form' ? 'border-[#000075] text-[#000075]' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Submit New Block Request Form
        </button>
      </div>

      {subTab === 'list' ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center gap-3 bg-slate-50">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${user.department} demands by ID, section, type...`}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-[#000075]"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-600">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="APPROVED">Approved</option>
                <option value="MODIFIED">Modified &amp; Approved</option>
                <option value="REJECTED">Rejected</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-600">Urgency:</span>
              <select
                value={urgencyFilter}
                onChange={(e) => setUrgencyFilter(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium"
              >
                <option value="ALL">All Urgencies</option>
                <option value="ROUTINE">Routine</option>
                <option value="PRIORITY">Priority</option>
                <option value="CRITICAL">Critical Emergency</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-[11px] uppercase tracking-wider text-slate-600 border-b border-slate-200">
                  <th className="py-3 px-4">Request ID</th>
                  <th className="py-3 px-4">Section</th>
                  <th className="py-3 px-4">Block Type</th>
                  <th className="py-3 px-4">Date &amp; Duration</th>
                  <th className="py-3 px-4">Urgency</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      No department block demands match the active filters.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((r) => (
                    <tr key={r.requestCode} className="hover:bg-slate-50/80">
                      <td className="py-3 px-4 align-top">
                        <div className="font-mono font-bold text-[#000075]">{r.requestCode}</div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Filed {new Date(r.filedAt).toLocaleDateString('en-IN')}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-900">{r.sectionLabel}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.stationStretch} · {r.kmRange}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-800">{r.blockType}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 max-w-xs truncate">{r.justification}</div>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="font-semibold text-slate-800">
                          {r.proposedDate} · {r.startTime} - {r.endTime} ({r.requestedDurationMins}m)
                        </div>
                        {r.grantedStartTime && (
                          <div className="text-[11px] font-bold text-emerald-700 mt-0.5">
                            Granted: {r.grantedStartTime} - {r.grantedEndTime}
                          </div>
                        )}
                        <button
                          onClick={() => onInspectImpact(r)}
                          className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-100 border border-slate-200 text-[10px] font-semibold text-slate-700"
                        >
                          <Train className="w-3 h-3 text-[#000075]" />
                          {r.passengerDelayMins}m P | {r.freightDelayMins}m F
                        </button>
                      </td>
                      <td className="py-3 px-4 align-top">
                        <span
                          className={`inline-block px-2 py-0.5 rounded border text-[11px] font-bold ${
                            r.urgency === 'CRITICAL'
                              ? 'bg-red-50 text-red-700 border-red-300'
                              : r.urgency === 'PRIORITY'
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : 'bg-slate-100 text-slate-700 border-slate-300'
                          }`}
                        >
                          {r.urgencyLabel}
                        </span>
                      </td>
                      <td className="py-3 px-4 align-top">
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
                          <div className="mt-1 inline-block px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200 font-mono text-[10px]">
                            {r.bundleId}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-right space-x-1.5 whitespace-nowrap">
                        <button
                          onClick={() => onViewMemo(r)}
                          className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold"
                        >
                          View Memo
                        </button>
                        {(r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED') && (
                          <button
                            onClick={() => onCloseBlock(r)}
                            className="px-2.5 py-1.5 rounded bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold"
                          >
                            Close Block
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Submit New Block Requisition Form */
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="bg-[#001B44] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-bold">Department: {user.department}</span>
              <span>•</span>
              <span>Division: {selectedZone === 'ALL' ? 'Delhi (DLI) (ALL)' : selectedZone}</span>
              <span>•</span>
              <span>Officer ID: {user.officerCode}</span>
            </div>
            <span className="px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[11px]">
              Auto-Status: Pending Review
            </span>
          </div>

          <div className="p-5 space-y-5">
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg p-3 flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {formError}
              </div>
            )}

            {/* 1. Reported Safety Defect */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Reported Safety Defect (optional)</label>
              <select
                value={defectCode}
                onChange={(e) => handleDefectChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="">Create from a new maintenance demand</option>
                {zoneDefects.map((d) => (
                  <option key={d.defectCode} value={d.defectCode}>
                    {d.defectCode} | {d.sectionCode} | Risk {d.riskScore.toFixed(1)} ({d.sourceSystem})
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Railway Division & Section */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Railway Division &amp; Section *</label>
                <select
                  value={sectionCode}
                  onChange={(e) => setSectionCode(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  {zoneSections.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.label} (KM {s.kmStart} - {s.kmEnd})
                    </option>
                  ))}
                  <option value="CUSTOM">Custom Section (Type Below)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Line / Track</label>
                <select
                  value={lineTrack}
                  onChange={(e) => setLineTrack(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option>Main Line</option>
                  <option>Up Line</option>
                  <option>Down Line</option>
                  <option>Loop Line</option>
                  <option>Yard Line</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">KM Post Range</label>
                <input
                  type="text"
                  value={kmRange}
                  onChange={(e) => setKmRange(e.target.value)}
                  placeholder="e.g. KM 12/40 - KM 14/80"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            {sectionCode === 'CUSTOM' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-200">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Custom Section Code *</label>
                  <input
                    type="text"
                    value={customSection}
                    onChange={(e) => setCustomSection(e.target.value)}
                    placeholder="e.g. NDLS-GZB"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Station Stretch</label>
                  <input
                    type="text"
                    value={stationStretch}
                    onChange={(e) => setStationStretch(e.target.value)}
                    placeholder="e.g. NDLS ➔ GZB"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
              </div>
            )}

            {/* 3. Block Type */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Block Type *</label>
              <select
                value={blockType}
                onChange={(e) => setBlockType(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                {BLOCK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Proposed Window & Real-time Duration */}
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-bold text-slate-800 mb-3">
                Proposed Window &amp; Real-time Duration (24-Hour Railway Time Format)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Proposed Date *</label>
                  <input
                    type="date"
                    required
                    value={proposedDate}
                    onChange={(e) => setProposedDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Time (HH:mm) *</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">End Time (HH:mm) *</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
                  />
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">
                  <div className="text-[10px] font-bold uppercase text-blue-700">Duration Requested (Auto-calculated)</div>
                  <div className="text-xs font-extrabold text-[#000075]">{durationText}</div>
                </div>
              </div>
            </div>

            {/* 5. Urgency Level */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Urgency Level *</label>
              <select
                value={urgency}
                onChange={(e) => setUrgency(e.target.value as Urgency)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="ROUTINE">Routine (Regular Periodic Maintenance)</option>
                <option value="PRIORITY">Priority (High Track Vibrations / Train Punctuality Delay)</option>
                <option value="CRITICAL">Critical Emergency (Rail Defect / OHE Flash / Safety Hazard)</option>
              </select>
            </div>

            {/* 6. Machinery / Equipment */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Machinery / Equipment Required *</label>
              <div className="flex flex-wrap gap-2 mb-2.5">
                {MACHINERY_PILLS.map((pill) => {
                  const active = selectedMachinery.includes(pill)
                  return (
                    <button
                      type="button"
                      key={pill}
                      onClick={() => toggleMachinery(pill)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition flex items-center gap-1 ${
                        active
                          ? 'bg-[#000075] text-white border-[#000075]'
                          : 'bg-white text-slate-700 border-slate-300 hover:border-blue-400'
                      }`}
                    >
                      <Wrench className="w-3 h-3" />
                      {pill}
                    </button>
                  )
                })}
              </div>
              <input
                type="text"
                value={extraMachinery}
                onChange={(e) => setExtraMachinery(e.target.value)}
                placeholder="Or type additional machinery / gang serials (comma-separated)..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            {/* 7. Justification */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Justification / Operational Reason *</label>
              <textarea
                required
                rows={3}
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                placeholder="Enter detailed technical scope, defect reference, or safety necessity..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setSubTab('list')}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Cancel &amp; Return to Table
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Reset Form
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Block Request'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  )
}
