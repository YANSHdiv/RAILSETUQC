import jsPDF from 'jspdf'
import { BlockRequest, TrainImpactResponse } from '../types/railsetu'

function csvEscape(v: string | number | null | undefined): string {
  const str = String(v ?? '')
  return `"${str.replace(/"/g, '""')}"`
}

export function exportRequestsCsv(requests: BlockRequest[], filename = 'railsetu-demands.csv') {
  const header = [
    'Request ID', 'Department', 'Officer', 'Zone', 'Section', 'Line', 'KM Range',
    'Block Type', 'Proposed Date', 'Requested Window', 'Granted Window',
    'Urgency', 'Status', 'Bundle ID', 'ML Risk', 'Passenger Delay (m)', 'Freight Delay (m)', 'Justification'
  ]
  const rows = requests.map((r) => [
    r.requestCode,
    r.department,
    r.officerName,
    r.zoneCode,
    r.sectionCode,
    r.lineTrack,
    r.kmRange,
    r.blockType,
    r.proposedDate,
    `${r.startTime}-${r.endTime}`,
    r.grantedStartTime ? `${r.grantedStartTime}-${r.grantedEndTime}` : '-',
    r.urgencyLabel,
    r.statusLabel,
    r.bundleId || '-',
    r.mlRiskScore.toFixed(1),
    r.passengerDelayMins,
    r.freightDelayMins,
    r.justification,
  ])
  const content = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function exportRequestsPdf(requests: BlockRequest[], title = 'RAILSETU Corridor Maintenance Schedule') {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' })
  doc.setFillColor(0, 0, 117)
  doc.rect(0, 0, 842, 54, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.text('INDIAN RAILWAYS · RAILSETU OFFICIAL REPORT', 30, 26)
  doc.setFontSize(10)
  doc.text(`${title} · Generated ${new Date().toLocaleString()}`, 30, 42)

  doc.setTextColor(15, 23, 42)
  let y = 80
  doc.setFontSize(9)
  doc.setFont('helvetica', 'bold')
  doc.text('Request ID', 30, y)
  doc.text('Dept', 135, y)
  doc.text('Section', 180, y)
  doc.text('Date', 255, y)
  doc.text('Window', 325, y)
  doc.text('Urgency', 410, y)
  doc.text('Status', 495, y)
  doc.text('Bundle / Impact', 580, y)
  y += 8
  doc.line(30, y, 810, y)
  y += 14
  doc.setFont('helvetica', 'normal')

  requests.slice(0, 28).forEach((r) => {
    if (y > 540) {
      doc.addPage()
      y = 40
    }
    const win = r.grantedStartTime ? `${r.grantedStartTime}-${r.grantedEndTime}` : `${r.startTime}-${r.endTime}`
    doc.text(r.requestCode, 30, y)
    doc.text(r.department, 135, y)
    doc.text(r.sectionCode, 180, y)
    doc.text(r.proposedDate, 255, y)
    doc.text(win, 325, y)
    doc.text(r.urgencyLabel.slice(0, 14), 410, y)
    doc.text(r.statusLabel, 495, y)
    doc.text(`${r.bundleId || '-'} (${r.passengerDelayMins}m P | ${r.freightDelayMins}m F)`, 580, y)
    y += 16
  })

  doc.save('railsetu-report.pdf')
}

export function exportMemoPdf(r: BlockRequest) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  doc.setFillColor(0, 27, 68)
  doc.rect(0, 0, 595, 70, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(14)
  doc.text('GOVERNMENT OF INDIA · MINISTRY OF RAILWAYS', 36, 28)
  doc.setFontSize(11)
  doc.text(`OFFICIAL BLOCK REQUISITION MEMO #${r.requestCode}`, 36, 48)

  doc.setTextColor(15, 23, 42)
  doc.setFontSize(10)
  let y = 96
  const rows: [string, string][] = [
    ['Requisition Status', r.status === 'MODIFIED_APPROVED' ? 'APPROVED (WITH TIME ADJUSTMENT)' : r.statusLabel.toUpperCase()],
    ['Priority / ML Risk', `${r.priorityLabel} (${r.mlRiskScore.toFixed(1)} ${r.mlRiskTier})`],
    ['Originating Department', r.department],
    ['Submitting Officer', `${r.officerName} (${r.officerCode})`],
    ['Track & Section', `${r.sectionLabel} · ${r.lineTrack} · ${r.kmRange}`],
    ['Block Type', r.blockType],
    ['Proposed Date & Window', `${r.proposedDate} · ${r.startTime} - ${r.endTime} (${r.requestedDurationMins} mins)`],
    ['Approved Schedule', r.grantedStartTime ? `${r.grantedStartTime} - ${r.grantedEndTime}` : 'Pending Sanction'],
    ['Coordinated Bundle ID', r.bundleId || 'Single Corridor Block'],
    ['Deployed Machinery', r.machinery.join(', ') || 'Standard Maintenance Gang'],
    ['G&SR Safety Audit (GSR-PSR-05)', r.gsrAuditCompliant ? `COMPLIANT — ${r.tsrOrder || 'TSR Issued'}` : 'ATTENTION: 30 km/h TSR caution required for adjacent track'],
    ['Train Movement Impact', `${r.passengerDelayMins} mins Passenger Delay | ${r.freightDelayMins} mins Freight Detention`],
    ['Technical Justification', r.justification],
  ]

  rows.forEach(([k, v]) => {
    doc.setFont('helvetica', 'bold')
    doc.text(`${k}:`, 36, y)
    doc.setFont('helvetica', 'normal')
    const lines = doc.splitTextToSize(v, 360)
    doc.text(lines, 200, y)
    y += Math.max(20, lines.length * 14 + 6)
  })

  doc.save(`MEMO-${r.requestCode}.pdf`)
}

export function exportImpactReportCsv(impact: TrainImpactResponse) {
  const header = ['Train Number', 'Train Name', 'Category', 'Route', 'Scheduled Time', 'Delay / Regulation', 'Mitigation']
  const rows = impact.affectedTrains.map((t) => [
    t.trainNumber, t.trainName, t.category, t.route, t.scheduledTime, t.delayRegulation, t.operationalMitigation,
  ])
  const content = [header, ...rows].map((row) => row.map(csvEscape).join(',')).join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `impact-${impact.requestCode}.csv`
  a.click()
  URL.revokeObjectURL(url)
}
