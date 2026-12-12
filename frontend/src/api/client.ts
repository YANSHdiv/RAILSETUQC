import {
  BlockRequest,
  BootstrapData,
  ChainVerificationResult,
  CpSatSolveResponse,
  ExecutiveAnalyticsResponse,
  LedgerEntry,
  NotificationEvent,
  TrainImpactResponse,
  Urgency,
  UserInfo,
} from '../types/railsetu'

const TOKEN_KEY = 'railsetu_jwt_token'
export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  const res = await fetch(`${API_BASE}${path}`, { ...init, headers })
  if (!res.ok) {
    let msg = `Request failed (${res.status})`
    try {
      const err = await res.json()
      msg = err.message || err.error || msg
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(msg)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export const api = {
  login: (username: string, password: string) =>
    request<{ token: string; user: UserInfo }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request<UserInfo>('/api/auth/me'),
  bootstrap: (zone = 'ALL') => request<BootstrapData>(`/api/bootstrap?zone=${encodeURIComponent(zone)}`),
  listRequests: (params: { zone?: string; dept?: string; status?: string; section?: string; urgency?: string; q?: string }) => {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([k, v]) => {
      if (v) sp.set(k, v)
    })
    return request<BlockRequest[]>(`/api/requests?${sp.toString()}`)
  },
  createRequest: (payload: {
    defectCode?: string
    zoneCode: string
    sectionCode: string
    customSectionLabel?: string
    stationStretch?: string
    lineTrack?: string
    kmRange?: string
    blockType: string
    proposedDate: string
    startTime: string
    endTime: string
    urgency: Urgency
    machinery: string[]
    justification: string
  }) =>
    request<BlockRequest>('/api/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  approveRequest: (code: string) => request<BlockRequest>(`/api/requests/${encodeURIComponent(code)}/approve`, { method: 'POST' }),
  modifyRequest: (code: string, payload: { startTime: string; endTime: string; tsrOrder?: string; modificationReason: string }) =>
    request<BlockRequest>(`/api/requests/${encodeURIComponent(code)}/modify`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  rejectRequest: (code: string, reason: string) =>
    request<BlockRequest>(`/api/requests/${encodeURIComponent(code)}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  updateTsr: (code: string, tsrOrder: string, speedLimitKmph: number) =>
    request<BlockRequest>(`/api/requests/${encodeURIComponent(code)}/tsr`, {
      method: 'POST',
      body: JSON.stringify({ tsrOrder, speedLimitKmph }),
    }),
  bundleRequests: (codeA: string, codeB: string) =>
    request<BlockRequest[]>(`/api/requests/${encodeURIComponent(codeA)}/bundle/${encodeURIComponent(codeB)}`, {
      method: 'POST',
    }),
  closeBlock: (code: string, payload: { lineCleared: boolean; toolsRemoved: boolean; powerRestored: boolean; remarks: string }) =>
    request<BlockRequest>(`/api/requests/${encodeURIComponent(code)}/close`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  clearAllRequests: () => request<{ status: string }>('/api/requests', { method: 'DELETE' }),
  resetDemoRequests: () => request<{ status: string }>('/api/requests/reset-demo', { method: 'POST' }),
  getImpact: (code: string) => request<TrainImpactResponse>(`/api/requests/${encodeURIComponent(code)}/impact`),
  solveCpSat: (alpha: number, zone: string) =>
    request<CpSatSolveResponse>('/api/cp-sat/solve', {
      method: 'POST',
      body: JSON.stringify({ alpha, zone }),
    }),
  publishCpSat: (alpha: number, zone: string) =>
    request<CpSatSolveResponse>('/api/cp-sat/publish', {
      method: 'POST',
      body: JSON.stringify({ alpha, zone }),
    }),
  getAnalytics: (zone = 'ALL') => request<ExecutiveAnalyticsResponse>(`/api/analytics/impact?zone=${encodeURIComponent(zone)}`),
  listNotifications: () => request<NotificationEvent[]>('/api/notifications'),
  markAllNotificationsRead: () => request<{ status: string }>('/api/notifications/read-all', { method: 'POST' }),
  clearNotifications: () => request<{ status: string }>('/api/notifications', { method: 'DELETE' }),
  listLedger: () => request<LedgerEntry[]>('/api/ledger'),
  verifyLedger: () => request<ChainVerificationResult>('/api/ledger/verify'),
  chatSaarthi: (message: string, zone: string) =>
    request<{ reply: string; mode: string; timestamp: string }>('/api/gemini/chat', {
      method: 'POST',
      body: JSON.stringify({ message, zone }),
    }),
}
