import React, { useMemo } from 'react'
import { BlockRequest, TrainSchedule } from '../types/railsetu'

interface Props {
  stations: string[]
  trains: TrainSchedule[]
  requests: BlockRequest[]
  onInspectImpact: (req: BlockRequest) => void
}

const STATION_MAP = new Map<string, number>([
  ['DLI', 0],
  ['NDLS', 1],
  ['DEC', 2],
  ['GZB', 3],
  ['FDB', 4],
  ['GGN', 5],
  ['PWL', 6],
  ['MTC', 7],
  ['ALJN', 8],
  ['MTJ', 9],
  ['VAPI', 10],
  ['ST', 11],
  ['NZM', 12],
  ['PNP', 13],
  ['UMB', 14],
])

function resolveStationBand(sectionCode: string): [number, number] {
  const parts = sectionCode.toUpperCase().split('-')
  const i1 = parts[0] ? STATION_MAP.get(parts[0]) : undefined
  const i2 = parts[1] ? STATION_MAP.get(parts[1]) : undefined
  if (i1 !== undefined && i2 !== undefined) {
    return [Math.min(i1, i2), Math.max(i1, i2)]
  }
  if (i1 !== undefined) return [Math.max(0, i1 - 1), Math.min(14, i1 + 1)]
  // Deterministic corridor band for non-NCR zones so blocks are clearly plotted
  let hash = 0
  for (let i = 0; i < sectionCode.length; i++) hash = (hash * 31 + sectionCode.charCodeAt(i)) % 12
  return [hash, Math.min(14, hash + 2)]
}

export const StringChartView: React.FC<Props> = ({ stations, trains, requests, onInspectImpact }) => {
  const activeBlocks = useMemo(
    () => requests.filter((r) => r.status === 'PENDING' || r.status === 'APPROVED' || r.status === 'MODIFIED_APPROVED'),
    [requests]
  )

  const width = 1140
  const height = 560
  const padL = 70
  const padR = 26
  const padT = 26
  const padB = 34
  const plotW = width - padL - padR
  const plotH = height - padT - padB

  const xOf = (min: number) => padL + (Math.max(0, Math.min(1440, min)) / 1440) * plotW
  const yOf = (idx: number) =>
    padT + (Math.max(0, Math.min(stations.length - 1, idx)) / Math.max(1, stations.length - 1)) * plotH

  return (
    <div className="rounded-xl border border-[#003366]/20 bg-white shadow-sm overflow-hidden">
      {/* Header matching prototype */}
      <div className="bg-[#003366] text-white px-5 py-4 border-b-4 border-[#FF9900] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-extrabold">String Chart (Marey Time-Distance Chart)</h2>
          <p className="text-xs text-blue-200">Time-distance train paths with live maintenance windows</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold">
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-1 bg-[#2563eb] inline-block rounded" /> Passenger
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-1 bg-[#d49a00] inline-block rounded" /> Express / Rajdhani
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-4 h-1 bg-[#16a34a] inline-block rounded" /> Freight rake
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3.5 h-3 border border-[#dc2626] bg-red-500/30 inline-block" /> Red bands: active block requests
          </span>
          <span className="px-2.5 py-1 rounded-full bg-[#002244] border border-blue-700 text-amber-300 font-bold">
            {stations.length} stations · {trains.length} trains · {activeBlocks.length} active blocks
          </span>
        </div>
      </div>

      {/* SVG Canvas */}
      <div className="p-4 overflow-x-auto bg-white">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[920px] h-auto">
          <defs>
            <pattern id="marey-hatch" width="8" height="8" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
              <rect width="8" height="8" fill="rgba(220,38,38,0.12)" />
              <line x1="0" y1="0" x2="0" y2="8" stroke="rgba(220,38,38,0.45)" strokeWidth="2" />
            </pattern>
          </defs>

          <rect x={padL} y={padT} width={plotW} height={plotH} fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* Horizontal station baselines */}
          {stations.map((st, idx) => {
            const y = yOf(idx)
            return (
              <g key={st}>
                <line x1={padL} y1={y} x2={padL + plotW} y2={y} stroke="#e2e8f0" strokeWidth="1" />
                <text x={padL - 8} y={y + 3.5} fontSize="10" fontWeight="bold" fill="#334155" textAnchor="end">
                  {st}
                </text>
              </g>
            )
          })}

          {/* Vertical hourly grid lines (00:00 - 24:00) */}
          {Array.from({ length: 25 }).map((_, h) => {
            const x = xOf(h * 60)
            return (
              <g key={h}>
                <line
                  x1={x}
                  y1={padT}
                  x2={x}
                  y2={padT + plotH}
                  stroke={h === 0 || h === 24 ? '#64748b' : '#cbd5e1'}
                  strokeWidth={h === 0 || h === 24 ? 2.5 : 1}
                  strokeDasharray={h === 0 || h === 24 ? undefined : '2 3'}
                />
                {h % 2 === 0 && (
                  <text x={x} y={height - 10} fontSize="10" fontWeight="bold" fill="#475569" textAnchor="middle">
                    {String(h).padStart(2, '0')}:00
                  </text>
                )}
              </g>
            )
          })}

          {/* 250 Train Paths */}
          {trains.map((t) => {
            const x1 = xOf(t.departureMinute)
            const x2 = xOf(t.arrivalMinute)
            const y1 = yOf(t.startStationIdx)
            const y2 = yOf(t.endStationIdx)
            const midX = (x1 + x2) / 2
            const midY = (y1 + y2) / 2
            const stroke = t.category.includes('Express')
              ? '#d49a00'
              : t.category.includes('Freight')
              ? '#16a34a'
              : '#2563eb'
            return (
              <g key={t.id} opacity="0.62">
                <polyline points={`${x1},${y1} ${midX},${midY} ${x2},${y2}`} fill="none" stroke={stroke} strokeWidth="2.1" />
                <circle cx={x1} cy={y1} r="2.2" fill={stroke} />
                <circle cx={x2} cy={y2} r="2.2" fill={stroke} />
              </g>
            )
          })}

          {/* Active Maintenance Block Bands */}
          {activeBlocks.map((b) => {
            const sMin = b.grantedStartMinute ?? b.startMinute
            const eMin = b.grantedEndMinute ?? b.endMinute
            const actualEnd = eMin > sMin ? eMin : Math.min(1440, sMin + b.effectiveDurationMins)
            const [sIdx, eIdx] = resolveStationBand(b.sectionCode)
            const bx = xOf(sMin)
            const bw = Math.max(14, xOf(actualEnd) - bx)
            const by = yOf(sIdx) - 6
            const bh = Math.max(24, yOf(eIdx) - yOf(sIdx) + 12)
            return (
              <g key={b.requestCode} onClick={() => onInspectImpact(b)} className="cursor-pointer">
                <rect x={bx} y={by} width={bw} height={bh} fill="url(#marey-hatch)" stroke="#dc2626" strokeWidth="2" rx="3" />
                <text x={bx + 4} y={by + 12} fontSize="9" fontWeight="bold" fill="#991b1b">
                  {b.requestCode} ({b.department})
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}
