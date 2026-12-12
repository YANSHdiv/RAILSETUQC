import React, { useEffect, useState } from 'react'
import { Download, Train, X } from 'lucide-react'
import { api } from '../api/client'
import { BlockRequest, TrainImpactResponse } from '../types/railsetu'
import { exportImpactReportCsv } from '../utils/exporters'

interface Props {
  req: BlockRequest
  onClose: () => void
}

export const AffectedTrainsModal: React.FC<Props> = ({ req, onClose }) => {
  const [impact, setImpact] = useState<TrainImpactResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .getImpact(req.requestCode)
      .then(setImpact)
      .finally(() => setLoading(false))
  }, [req.requestCode])

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold flex items-center gap-1.5">
              <Train className="w-3.5 h-3.5" />
              COA TIMETABLE PATH INTERSECTION
            </div>
            <h3 className="text-base font-extrabold mt-0.5">
              Affected Train Movements &amp; Operations · {req.requestCode}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {impact && (
              <button
                onClick={() => exportImpactReportCsv(impact)}
                className="px-3 py-1.5 rounded bg-white text-slate-900 text-xs font-bold flex items-center gap-1 hover:bg-slate-100"
              >
                <Download className="w-3.5 h-3.5" />
                Export impact report
              </button>
            )}
            <button onClick={onClose} className="text-blue-200 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          {loading || !impact ? (
            <div className="py-12 text-center text-slate-500 font-semibold">Simulating COA train paths...</div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Line capacity utilization</div>
                  <div className="text-xl font-extrabold text-[#000075] mt-0.5">{impact.lineCapacityUtilizationPct}%</div>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-slate-500">Daily scheduled trains</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-0.5">{impact.dailyScheduledTrains}</div>
                </div>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-amber-800">Affected in block window</div>
                  <div className="text-xl font-extrabold text-amber-800 mt-0.5">{impact.affectedCount}</div>
                </div>
                <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                  <div className="text-[10px] font-bold uppercase text-emerald-800">Safety margin envelope</div>
                  <div className="text-sm font-extrabold text-emerald-800 mt-1">{impact.safetyMarginEnvelope}</div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-extrabold text-slate-800 mb-1">Section capacity &amp; timetable breakdown</div>
                  <div>Line type: <strong>{impact.lineType}</strong></div>
                  <div>Total tracks: <strong>{impact.totalTracks}</strong></div>
                  <div>Max hourly capacity: <strong>{impact.maxHourlyCapacity} trains/hr</strong></div>
                  <div>Criticality: <strong>{impact.criticality}</strong></div>
                </div>
                <div className="border border-slate-200 rounded-lg p-3.5 space-y-1">
                  <div className="font-extrabold text-slate-800 mb-1">Operational envelope</div>
                  <div>Section: <strong>{impact.sectionLabel}</strong></div>
                  <div>Passenger delay exposure: <strong>{impact.passengerDelayMins} mins</strong></div>
                  <div>Freight detention exposure: <strong>{impact.freightDelayMins} mins</strong></div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-[10px] uppercase tracking-wider text-slate-600 border-b border-slate-200">
                      <th className="py-2.5 px-3">Train number &amp; name</th>
                      <th className="py-2.5 px-3">Service category</th>
                      <th className="py-2.5 px-3">Scheduled section time</th>
                      <th className="py-2.5 px-3">Delay / regulation</th>
                      <th className="py-2.5 px-3">Operational mitigation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {impact.affectedTrains.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          Zero scheduled train intersections inside this corridor block window.
                        </td>
                      </tr>
                    ) : (
                      impact.affectedTrains.map((t) => (
                        <tr key={t.trainNumber} className="hover:bg-slate-50">
                          <td className="py-2 px-3 font-bold text-slate-900">
                            {t.trainNumber} {t.trainName} <span className="text-slate-500 font-normal">({t.route})</span>
                          </td>
                          <td className="py-2 px-3">{t.category}</td>
                          <td className="py-2 px-3 font-mono">{t.scheduledTime}</td>
                          <td className="py-2 px-3 text-amber-800 font-semibold">{t.delayRegulation}</td>
                          <td className="py-2 px-3 text-slate-600">{t.operationalMitigation}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
