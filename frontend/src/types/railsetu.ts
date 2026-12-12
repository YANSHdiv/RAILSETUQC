export type Role = 'ENG' | 'ST' | 'TRD' | 'CTL'
export type Urgency = 'ROUTINE' | 'PRIORITY' | 'CRITICAL'
export type BlockStatus = 'PENDING' | 'APPROVED' | 'MODIFIED_APPROVED' | 'REJECTED' | 'CLOSED'
export type NavTab = 'demands' | 'analytics' | 'gantt' | 'string' | 'ledger'

export interface UserInfo {
  username: string
  role: Role
  department: string
  displayName: string
  designation: string
  officerCode: string
  defaultZone: string
}

export interface ZoneOption {
  code: string
  label: string
  division: string
}

export interface CorridorSection {
  code: string
  zoneCode: string
  zoneName: string
  division: string
  label: string
  startStation: string
  endStation: string
  kmStart: number
  kmEnd: number
  lineType: string
  totalTracks: number
  maxHourlyCapacity: number
  criticality: string
}

export interface DefectRecord {
  defectCode: string
  sourceSystem: string
  department: string
  sectionCode: string
  zoneCode: string
  severity: number
  riskScore: number
  overdueDays: number
  title: string
  description: string
}

export interface TrainSchedule {
  id: number
  trainNumber: string
  trainName: string
  category: string
  sectionCode: string
  zoneCode: string
  originStation: string
  destStation: string
  startStationIdx: number
  endStationIdx: number
  departureMinute: number
  arrivalMinute: number
}

export interface BootstrapData {
  zones: ZoneOption[]
  sections: CorridorSection[]
  defects: DefectRecord[]
  mareyStations: string[]
  mareyTrains: TrainSchedule[]
  totalTrainCount: number
  crisIngest: {
    TMS: number
    SMMS: number
    TDMS: number
    COA: number
    syncedAt: string
  }
}

export interface ConflictDetail {
  hasConflict: boolean
  type: string
  message: string
  conflictingRequestCode: string | null
  tip: string | null
}

export interface BlockRequest {
  id: number
  requestCode: string
  department: 'ENG' | 'S&T' | 'TRD'
  officerName: string
  officerShortName: string
  officerCode: string
  zoneCode: string
  divisionName: string
  sectionCode: string
  sectionLabel: string
  stationStretch: string
  lineTrack: string
  kmRange: string
  blockType: string
  proposedDate: string
  startTime: string
  endTime: string
  startMinute: number
  endMinute: number
  requestedDurationMins: number
  grantedStartTime: string | null
  grantedEndTime: string | null
  grantedStartMinute: number | null
  grantedEndMinute: number | null
  effectiveDurationMins: number
  urgency: Urgency
  urgencyLabel: string
  priorityLabel: string
  machinery: string[]
  defectCode: string | null
  justification: string
  status: BlockStatus
  statusLabel: string
  bundleId: string | null
  collabDepartments: string[]
  mlRiskScore: number
  mlRiskTier: 'LOW' | 'MEDIUM' | 'HIGH'
  tsrOrder: string | null
  gsrAuditCompliant: boolean
  modificationReason: string | null
  passengerDelayMins: number
  freightDelayMins: number
  fitCertificateRemarks: string | null
  conflict: ConflictDetail
  filedAt: string
  updatedAt: string
}

export interface CpSatBundleProposal {
  bundleId: string | null
  groupType: 'TRIPLET' | 'PAIR' | 'SINGLE'
  requestCodes: string[]
  departments: string[]
  sectionCode: string
  proposedDate: string
  recommendedStartTime: string
  recommendedEndTime: string
  passengerMinutesBefore: number
  passengerMinutesAfter: number
  freightMinutesBefore: number
  freightMinutesAfter: number
  rationale: string
}

export interface CpSatSolveResponse {
  solverEngine: string
  alpha: number
  candidateCount: number
  bundledGroupCount: number
  estimatedPassengerMinutesBefore: number
  estimatedPassengerMinutesAfter: number
  passengerMinutesSaved: number
  proposals: CpSatBundleProposal[]
  summaryMessage: string
}

export interface AffectedTrainRow {
  trainNumber: string
  trainName: string
  category: string
  route: string
  scheduledTime: string
  delayRegulation: string
  operationalMitigation: string
}

export interface TrainImpactResponse {
  requestCode: string
  sectionCode: string
  sectionLabel: string
  lineType: string
  totalTracks: number
  maxHourlyCapacity: number
  criticality: string
  lineCapacityUtilizationPct: number
  dailyScheduledTrains: number
  affectedCount: number
  safetyMarginEnvelope: string
  passengerDelayMins: number
  freightDelayMins: number
  affectedTrains: AffectedTrainRow[]
}

export interface MetricComparison {
  label: string
  beforeValue: number
  afterValue: number
  unit: string
  improvementPct: number
  subtitle: string
}

export interface LineMapCorridorStatus {
  code: string
  zoneCode: string
  label: string
  startStation: string
  endStation: string
  kmStart: number
  kmEnd: number
  criticality: string
  activeBlocks: number
  pendingBlocks: number
  conflictBlocks: number
  defectCount: number
  maxDefectRisk: number
  requestCodes: string[]
}

export interface ExecutiveAnalyticsResponse {
  zone: string
  assetAvailability: MetricComparison
  shadowBlockUtilization: MetricComparison
  cascadingDelayReduction: MetricComparison
  monthlyTrackHoursSaved: MetricComparison
  monthToDateHoursSaved: number
  bundledWorkloadSummary: string
  delayExposureSummary: string
  capacityRecoveredSummary: string
  savingsTrend: { dayLabel: string; hoursSaved: number; cumulativeHours: number }[]
  lineMapCorridors: LineMapCorridorStatus[]
  totalBlocks: number
  pendingCount: number
  approvedCount: number
  criticalCount: number
  conflictCount: number
}

export interface NotificationEvent {
  id: number
  targetRole: string
  requestCode: string | null
  eventType: string
  title: string
  message: string
  readFlag: boolean
  createdAt: string
}

export interface LedgerEntry {
  id: number
  sequenceNo: number
  eventType: string
  blockId: string
  department: string
  officerName: string
  eventTimestamp: string
  canonicalPayload: string
  payloadHash: string
  previousHash: string
}

export interface ChainVerificationResult {
  valid: boolean
  totalEntries: number
  brokenAtSequence: number | null
  message: string
}
