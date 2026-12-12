import React, { useEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  Activity,
  CheckCircle2,
  Clock,
  Compass,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Shield,
  Train,
  TrendingUp,
} from 'lucide-react'
import { ZONE_FOCUS_PRESETS, midpoint, resolveSectionCoords } from '../data/geoCoordinates'
import { BlockRequest, CorridorSection, ExecutiveAnalyticsResponse } from '../types/railsetu'

interface Props {
  selectedZone: string
  analytics: ExecutiveAnalyticsResponse | null
  requests: BlockRequest[]
  sections: CorridorSection[]
  onInspectRequest: (req: BlockRequest) => void
}

type CategoryStatus = 'WIP' | 'CONFLICT' | 'BUNDLED' | 'CLEAR'

function classifyRequest(r: BlockRequest): CategoryStatus {
  if (r.conflict?.hasConflict) return 'CONFLICT'
  if (r.bundleId) return 'BUNDLED'
  if (r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED') return 'WIP'
  if (r.status === 'PENDING') return 'WIP'
  return 'CLEAR'
}

const ZONE_DISPLAY: Record<string, string> = {
  ALL: 'All India (Pan-India Unified View)',
  NR: 'NR - Delhi Division (DLI)',
  WR: 'WR - Mumbai Central (MMCT)',
  CR: 'CR - Pune Division (PA)',
  ER: 'ER - Sealdah Division (SDAH)',
  SR: 'SR - Chennai Division (MAS)',
}

const formatHours = (mins: number) => {
  const h = mins / 60
  return Number.isInteger(h) ? `${h}` : h.toFixed(1)
}

export const LiveAnalyticsLineMap: React.FC<Props> = ({
  selectedZone,
  requests,
  sections,
  onInspectRequest,
}) => {
  const [deptFilter, setDeptFilter] = useState<'ALL' | 'ENG' | 'S&T' | 'TRD'>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | CategoryStatus>('ALL')
  const [activePossessionOnly, setActivePossessionOnly] = useState(true)
  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [fullscreen, setFullscreen] = useState(false)

  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapWrapperRef = useRef<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerGroupRef = useRef<L.LayerGroup | null>(null)
  const markersByCodeRef = useRef<Map<string, L.Marker>>(new Map())

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (r.status === 'REJECTED' || r.status === 'CLOSED') return false
      if (deptFilter !== 'ALL' && r.department !== deptFilter) return false
      if (activePossessionOnly && r.status !== 'PENDING' && r.status !== 'APPROVED' && r.status !== 'MODIFIED_APPROVED') {
        return false
      }
      const cat = classifyRequest(r)
      if (statusFilter !== 'ALL' && cat !== statusFilter) return false
      return true
    })
  }, [requests, deptFilter, statusFilter, activePossessionOnly])

  // Header status pills
  const headerCounts = useMemo(() => {
    const activeWip = filteredRequests.filter((r) => r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED').length
    const scheduled = filteredRequests.filter((r) => Boolean(r.bundleId)).length
    const pending = filteredRequests.filter((r) => r.status === 'PENDING').length
    return { activeWip, scheduled, pending }
  }, [filteredRequests])

  // Analytical Summary & 3 cards below map
  const metrics = useMemo(() => {
    let engMins = 0
    let stMins = 0
    let trdMins = 0
    let bundled = 0
    const sectionMinutes = new Map<string, { label: string; mins: number }>()

    filteredRequests.forEach((r) => {
      const m = r.effectiveDurationMins
      if (r.department === 'ENG') engMins += m
      else if (r.department === 'S&T') stMins += m
      else trdMins += m
      if (r.bundleId) bundled++
      const cur = sectionMinutes.get(r.sectionCode) || { label: r.sectionLabel, mins: 0 }
      cur.mins += m
      sectionMinutes.set(r.sectionCode, cur)
    })

    const totalMins = engMins + stMins + trdMins
    const totalHours = totalMins / 60
    const loadPct = Math.min(100, (totalHours / 384) * 100)
    const clearPct = Math.max(0, 100 - loadPct)
    const liveWipCount = filteredRequests.filter((r) => r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED').length
    const topSegment =
      Array.from(sectionMinutes.values()).sort((a, b) => b.mins - a.mins)[0]?.label || 'No active segment'

    return {
      totalHours,
      loadPct,
      clearPct,
      liveWipCount,
      safeMax: 29,
      engMins,
      stMins,
      trdMins,
      bundled,
      topSegment,
    }
  }, [filteredRequests])

  const focusPresets = useMemo(
    () => ZONE_FOCUS_PRESETS[selectedZone] || ZONE_FOCUS_PRESETS.ALL,
    [selectedZone]
  )

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return
    const map = L.map(mapContainerRef.current, {
      center: [28.61, 77.23],
      zoom: 5,
      zoomControl: false,
      attributionControl: true,
    })

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map)

    const group = L.layerGroup().addTo(map)
    mapRef.current = map
    layerGroupRef.current = group

    return () => {
      map.remove()
      mapRef.current = null
      layerGroupRef.current = null
    }
  }, [])

  // Resize Leaflet when fullscreen toggles
  useEffect(() => {
    const timer = window.setTimeout(() => {
      mapRef.current?.invalidateSize()
    }, 150)
    return () => window.clearTimeout(timer)
  }, [fullscreen])

  // Fingerprint so 5-second background sync does not clear markers / close popups when nothing changed
  const renderKey = useMemo(
    () =>
      [
        selectedZone,
        activePossessionOnly ? '1' : '0',
        statusFilter,
        filteredRequests
          .map((r) => `${r.requestCode}:${r.status}:${r.grantedStartTime || r.startTime}:${r.grantedEndTime || r.endTime}:${r.bundleId || ''}:${r.conflict?.hasConflict ? '1' : '0'}`)
          .join('|'),
      ].join('::'),
    [selectedZone, activePossessionOnly, statusFilter, filteredRequests]
  )
  const lastRenderKeyRef = useRef<string>('')

  // Render corridors & active block markers whenever filters or data change
  useEffect(() => {
    const map = mapRef.current
    const group = layerGroupRef.current
    if (!map || !group) return
    if (lastRenderKeyRef.current === renderKey) return
    lastRenderKeyRef.current = renderKey

    group.clearLayers()
    markersByCodeRef.current.clear()

    // Plot clear baseline corridors when showing CLEAR or when Active Possession Mode is toggled off
    if (statusFilter === 'CLEAR' || (!activePossessionOnly && statusFilter === 'ALL')) {
      const scopedSections =
        selectedZone === 'ALL' ? sections : sections.filter((s) => s.zoneCode === selectedZone)
      scopedSections.forEach((s) => {
        const [a, b] = resolveSectionCoords(s.code, s.zoneCode)
        L.polyline([a, b], { color: '#16a34a', weight: 3, opacity: 0.55 })
          .bindPopup(`<strong>${s.label}</strong><br/>Status: Clear Line (${s.lineType})`)
          .addTo(group)
      })
    }

    const bounds: L.LatLngExpression[] = []

    filteredRequests.forEach((r, idx) => {
      const [a, b] = resolveSectionCoords(r.sectionCode, r.zoneCode)
      const rawMid = midpoint(a, b)
      // Tiny deterministic offset if two blocks share the exact same corridor midpoint
      const jitter = (idx % 4) * 0.018
      const pos: [number, number] = [rawMid[0] + jitter, rawMid[1] + (idx % 2 === 0 ? jitter : -jitter)]
      bounds.push(a, b, pos)

      const cat = classifyRequest(r)
      const color =
        cat === 'CONFLICT'
          ? '#f59e0b'
          : cat === 'BUNDLED'
          ? '#2563eb'
          : cat === 'WIP'
          ? '#dc2626'
          : '#16a34a'
      const badgeLetter = cat === 'CONFLICT' ? '!' : cat === 'BUNDLED' ? 'B' : 'W'
      const deptPill = r.department === 'ENG' ? 'ENGINEERING' : r.department

      L.polyline([a, b], { color, weight: 5, opacity: 0.85 }).addTo(group)

      const icon = L.divIcon({
        className: 'railsetu-map-pin',
        html: `
          <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
            <div style="width:28px;height:28px;border-radius:9999px;background:${color};border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.35);color:#fff;font-weight:800;font-size:12px;display:flex;align-items:center;justify-content:center;">
              ${badgeLetter}
            </div>
            <div style="margin-top:3px;background:#0f172a;color:#fff;padding:2px 6px;border-radius:4px;font-size:9px;font-weight:700;white-space:nowrap;border:1px solid rgba(255,255,255,0.22);box-shadow:0 2px 6px rgba(0,0,0,0.3);">
              ${r.sectionCode} | ${deptPill} | ${r.effectiveDurationMins}m
            </div>
          </div>
        `,
        iconSize: [0, 0],
      })

      const marker = L.marker(pos, { icon }).addTo(group)
      marker.bindPopup(
        `
        <div style="font-family:sans-serif;font-size:12px;min-width:190px;">
          <div style="font-weight:800;color:#000075;">${r.requestCode}</div>
          <div style="color:#334155;margin-top:2px;"><b>${r.department}</b> · ${r.sectionLabel}</div>
          <div style="color:#475569;margin-top:2px;">Window: ${r.grantedStartTime || r.startTime} → ${r.grantedEndTime || r.endTime} (${r.effectiveDurationMins}m)</div>
          <div style="margin-top:4px;font-size:11px;color:#0f172a;">Machinery: ${r.machinery.join(', ') || 'Gang'}</div>
        </div>
      `,
        {
          autoPanPaddingTopLeft: L.point(230, 185),
          autoPanPaddingBottomRight: L.point(290, 25),
        }
      )
      markersByCodeRef.current.set(r.requestCode, marker)
    })

    if (bounds.length > 0 && !selectedCode) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [60, 60], maxZoom: 10 })
    }
  }, [renderKey, filteredRequests, sections, selectedZone, activePossessionOnly, statusFilter, selectedCode])

  const handleFocusPreset = (center: [number, number], zoom: number) => {
    setSelectedCode(null)
    mapRef.current?.flyTo(center, zoom, { duration: 0.8 })
  }

  const handleFitView = () => {
    setSelectedCode(null)
    const map = mapRef.current
    if (!map) return
    const pts: L.LatLngExpression[] = filteredRequests.flatMap((r) => resolveSectionCoords(r.sectionCode, r.zoneCode))
    if (pts.length > 0) {
      map.fitBounds(L.latLngBounds(pts), { padding: [60, 60], maxZoom: 10 })
    } else {
      const last = focusPresets[focusPresets.length - 1]
      map.flyTo(last.center, last.zoom, { duration: 0.7 })
    }
  }

  const handleRowClick = (r: BlockRequest) => {
    setSelectedCode(r.requestCode)
    const [a, b] = resolveSectionCoords(r.sectionCode, r.zoneCode)
    const mid = midpoint(a, b)
    mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    const map = mapRef.current
    if (map) {
      map.stop()
      map.setView(mid, 10, { animate: false })
      map.panBy([0, -125], { animate: false })
      markersByCodeRef.current.get(r.requestCode)?.openPopup()
    }
  }

  const safetySlots = Array.from({ length: metrics.safeMax })

  return (
    <div className="space-y-5">
      {/* Top Header + Filter Toolbar + Political Map Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Title Row */}
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#001B44] text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">Live Analytics &amp; Political Line Map</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold tracking-wide flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  POLITICAL MAP LIVE
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Real-time political-map monitoring of Indian Railways corridor possessions, active track blocks, safety limits, and engineering machinery allocations across{' '}
                {ZONE_DISPLAY[selectedZone] || selectedZone}.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500" />
              {headerCounts.activeWip} Active WIP Blocks
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {headerCounts.scheduled} Scheduled Windows
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              {headerCounts.pending} Pending Clearance
            </span>
          </div>
        </div>

        {/* Controls Bar: Department / Status / Active Track Possession Mode / Focus */}
        <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex items-center gap-1.5 font-semibold text-slate-600">
              <span>Department:</span>
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value as typeof deptFilter)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
              >
                <option value="ALL">All Departments (Eng, S&amp;T, TRD)</option>
                <option value="ENG">Engineering (P-Way)</option>
                <option value="S&T">S&amp;T (Signalling &amp; Telecom)</option>
                <option value="TRD">TRD (Traction 25kV OHE)</option>
              </select>
            </label>

            <label className="flex items-center gap-1.5 font-semibold text-slate-600">
              <span>Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
              >
                <option value="ALL">All Track Categories</option>
                <option value="WIP">Active Work In Progress</option>
                <option value="CONFLICT">Conflict Alert</option>
                <option value="BUNDLED">Bundled Window</option>
                <option value="CLEAR">Clear Line</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setActivePossessionOnly((v) => !v)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 transition ${
                activePossessionOnly
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
              Active Track Possession Mode
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-slate-500 font-semibold mr-1">Focus:</span>
            {focusPresets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleFocusPreset(p.center, p.zoom)}
                className="px-2.5 py-1 rounded-md bg-white hover:bg-blue-50 border border-slate-300 text-[11px] font-bold text-slate-700"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Leaflet Map Container with Floating Cards */}
        <div
          ref={mapWrapperRef}
          className={`relative isolate z-0 w-full bg-slate-200 ${fullscreen ? 'h-[78vh]' : 'h-[470px]'}`}
        >
          <div ref={mapContainerRef} className="w-full h-full" />

          {/* Left Floating LIVE LEGEND (z-[650] sits above tiles/markers 200-600, below Leaflet popups 700) */}
          <div className="absolute top-4 left-4 z-[650] w-52 rounded-xl bg-[#0f172a]/95 text-white p-3.5 shadow-xl border border-slate-700 backdrop-blur-sm">
            <div className="text-[11px] font-extrabold tracking-wider uppercase text-slate-200 pb-2 border-b border-slate-700 flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-amber-400" />
              LIVE LEGEND
            </div>
            <div className="py-2.5 space-y-2.5 text-[11px]">
              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 mt-1 shrink-0 ring-2 ring-red-400/40" />
                <div>
                  <div className="font-bold text-rose-300">Active Work In Progress</div>
                  <div className="text-[10px] text-slate-400">Track occupied &amp; blocked</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 mt-1 shrink-0" />
                <div>
                  <div className="font-bold text-amber-300">Conflict Alert</div>
                  <div className="text-[10px] text-slate-400">Time &amp; section overlap</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 mt-1 shrink-0" />
                <div>
                  <div className="font-bold text-blue-300">Bundled Window</div>
                  <div className="text-[10px] text-slate-400">Coordinated block possession</div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                <div>
                  <div className="font-bold text-emerald-300">Clear Line</div>
                  <div className="text-[10px] text-slate-400">Normal train traffic running</div>
                </div>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-700 flex items-center justify-between text-[10px] text-slate-400">
              <span>OpenStreetMap</span>
              <span className="text-emerald-400 font-bold">GPS Sync</span>
            </div>
          </div>

          {/* Right Floating ANALYTICAL SUMMARY + Map Controls */}
          <div className="absolute top-4 right-4 z-[650] flex items-start gap-2.5">
            <div className="w-60 rounded-xl bg-[#0f172a]/95 text-white p-3.5 shadow-xl border border-slate-700 backdrop-blur-sm hidden sm:block">
              <div className="text-[11px] font-extrabold tracking-wider uppercase text-slate-200 pb-2 border-b border-slate-700 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-cyan-400" />
                ANALYTICAL SUMMARY
              </div>
              <div className="pt-2.5 space-y-2 text-[11px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Active Possessions</span>
                  <span className="font-extrabold text-white">{filteredRequests.length}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Top Affected Line Segment</span>
                  <span className="font-bold text-amber-300 truncate max-w-[125px]" title={metrics.topSegment}>
                    {metrics.topSegment}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-300">Coordinated Joint Bundles</span>
                  <span className="font-extrabold text-white">{metrics.bundled}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setFullscreen((v) => !v)}
                title="Toggle fullscreen"
                className="w-9 h-9 rounded-lg bg-[#0f172a]/95 hover:bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow"
              >
                {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomIn()}
                title="Zoom in"
                className="w-9 h-9 rounded-lg bg-[#0f172a]/95 hover:bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => mapRef.current?.zoomOut()}
                title="Zoom out"
                className="w-9 h-9 rounded-lg bg-[#0f172a]/95 hover:bg-slate-800 text-white border border-slate-700 flex items-center justify-center shadow"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleFitView}
                title="Fit active corridor bounds"
                className="w-9 h-9 rounded-lg bg-[#0f172a]/95 hover:bg-slate-800 text-cyan-300 border border-slate-700 flex items-center justify-center shadow"
              >
                <LocateFixed className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Analytical KPI Cards Below Map */}
      <div className="space-y-4">
        {/* Card 1: DIVISION CAPACITY UTILIZATION */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              DIVISION CAPACITY UTILIZATION
            </span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-700">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl font-extrabold text-[#001B44]">{metrics.loadPct.toFixed(1)}%</span>
            <span className="text-sm text-slate-500 font-medium">Track Maintenance Load</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Active &amp; approved possessions utilize {metrics.totalHours.toFixed(1)} hours out of 384 available daily corridor track hours.
          </p>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-600">Corridor Track Capacity</span>
              <span className="text-emerald-700">{metrics.clearPct.toFixed(1)}% Clear Traffic</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-emerald-500 overflow-hidden flex">
              <div
                className="h-full bg-[#001B44]"
                style={{ width: `${Math.max(0.8, Math.min(100, metrics.loadPct))}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 2: LIVE ACTIVE BLOCKS VS SAFETY LIMIT */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              LIVE ACTIVE BLOCKS VS SAFETY LIMIT
            </span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <Shield className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-red-600">{metrics.liveWipCount}</span>
            <span className="text-sm text-slate-500 font-bold">/ {metrics.safeMax} Safe Max</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Currently occupied corridor sections simultaneously undergoing mechanical or civil works.
          </p>
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span className="text-slate-600">Divisional Safety Margin:</span>
              <span className="text-emerald-700 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {metrics.liveWipCount <= metrics.safeMax ? 'Within Safety Margin' : 'Safety Threshold Exceeded'}
              </span>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {safetySlots.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2 rounded-sm ${idx < metrics.liveWipCount ? 'bg-red-600' : 'bg-slate-200'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: DEPARTMENTAL TIME ALLOCATION */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              DEPARTMENTAL TIME ALLOCATION
            </span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-700">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2.5">
            <span className="text-3xl font-extrabold text-[#001B44]">{metrics.totalHours.toFixed(1)}</span>
            <span className="text-sm text-slate-500 font-medium">Total Sanctioned Hours</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Coordinated hours divided across Engineering (P-Way), S&amp;T, and TRD.
          </p>
          <div className="mt-4 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-blue-900">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                Engineering (P-Way):
              </span>
              <span className="font-extrabold text-slate-900">{formatHours(metrics.engMins)} hrs</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-emerald-900">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                Signal &amp; Telecom (S&amp;T):
              </span>
              <span className="font-extrabold text-slate-900">{formatHours(metrics.stMins)} hrs</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-semibold text-amber-900">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Traction (TRD 25kV):
              </span>
              <span className="font-extrabold text-slate-900">{formatHours(metrics.trdMins)} hrs</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Interactive Table: Active Corridor Requisitions On Political Grid */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-extrabold text-[#001B44] flex items-center gap-2">
              <Train className="w-4 h-4 text-[#000075]" />
              Active Corridor Requisitions On Political Grid ({filteredRequests.length})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any section below to immediately locate and zoom the map directly to the work site.
            </p>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            Showing {filteredRequests.length} plotted points
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-3 px-4">REQUISITION ID</th>
                <th className="py-3 px-4">DEPARTMENT</th>
                <th className="py-3 px-4">SECTION &amp; KM BOUNDARIES</th>
                <th className="py-3 px-4">SANCTION WINDOW</th>
                <th className="py-3 px-4">DEPLOYED MACHINERY</th>
                <th className="py-3 px-4 text-right">MEMO</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filteredRequests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    No active corridor requisitions match the selected Department / Status filter.
                  </td>
                </tr>
              ) : (
                filteredRequests.map((r) => {
                  const deptLabel = r.department === 'ENG' ? 'P-Way' : r.department
                  const deptPill =
                    r.department === 'ENG'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : r.department === 'S&T'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  const isSelected = selectedCode === r.requestCode
                  return (
                    <tr
                      key={r.requestCode}
                      onClick={() => handleRowClick(r)}
                      className={`cursor-pointer transition ${
                        isSelected ? 'bg-blue-50/90' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3.5 px-4 font-mono font-extrabold text-[#001B44]">
                        {r.requestCode}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-0.5 rounded border text-[11px] font-bold ${deptPill}`}>
                          {deptLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{r.sectionLabel}</div>
                        <div className="font-mono text-[11px] text-slate-500 mt-0.5">
                          {r.lineTrack} • {r.kmRange.replace(' - ', ' to ')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono font-extrabold text-slate-900">
                          {r.grantedStartTime || r.startTime} → {r.grantedEndTime || r.endTime}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{r.effectiveDurationMins} mins window</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">
                        {r.machinery.join(', ') || 'Standard Track Gang'}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onInspectRequest(r)
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-900 text-white text-[11px] font-bold"
                        >
                          Memo
                        </button>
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
