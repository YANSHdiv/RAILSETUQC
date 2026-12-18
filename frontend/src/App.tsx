import React, { useCallback, useEffect, useState } from 'react'
import { api, getStoredToken, setStoredToken } from './api/client'
import { AffectedTrainsModal } from './components/AffectedTrainsModal'
import { ConsoleShell } from './components/ConsoleShell'
import { ControllerDashboard } from './components/ControllerDashboard'
import { CpSatModal } from './components/CpSatModal'
import { GanttChartView } from './components/GanttChartView'
import { IntegrityLedgerView } from './components/IntegrityLedgerView'
import { LandingGateway } from './components/LandingGateway'
import { LiveAnalyticsLineMap } from './components/LiveAnalyticsLineMap'
import { LoginModal } from './components/LoginModal'
import { ModifySanctionModal } from './components/ModifySanctionModal'
import { OfficialMemoModal } from './components/OfficialMemoModal'
import { OfficerDashboard } from './components/OfficerDashboard'
import { RejectModal } from './components/RejectModal'
import { RulesEngineModal } from './components/RulesEngineModal'
import { SaarthiChatWidget } from './components/SaarthiChatWidget'
import { SafetyCheckoutModal } from './components/SafetyCheckoutModal'
import { StringChartView } from './components/StringChartView'
import { useRealtimeSync } from './hooks/useRealtimeSync'
import {
  BlockRequest,
  BootstrapData,
  ChainVerificationResult,
  ExecutiveAnalyticsResponse,
  LedgerEntry,
  NavTab,
  NotificationEvent,
  Role,
  UserInfo,
} from './types/railsetu'

export function App() {
  const [user, setUser] = useState<UserInfo | null>(null)
  const [loginRole, setLoginRole] = useState<Role | null>(null)
  const [selectedZone, setSelectedZone] = useState('ALL')
  const [activeTab, setActiveTab] = useState<NavTab>('demands')

  const [bootstrap, setBootstrap] = useState<BootstrapData | null>(null)
  const [requests, setRequests] = useState<BlockRequest[]>([])
  const [analytics, setAnalytics] = useState<ExecutiveAnalyticsResponse | null>(null)
  const [notifications, setNotifications] = useState<NotificationEvent[]>([])
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [ledgerVerification, setLedgerVerification] = useState<ChainVerificationResult | null>(null)

  // Modal states
  const [memoReq, setMemoReq] = useState<BlockRequest | null>(null)
  const [closeReq, setCloseReq] = useState<BlockRequest | null>(null)
  const [impactReq, setImpactReq] = useState<BlockRequest | null>(null)
  const [rulesReq, setRulesReq] = useState<BlockRequest | null>(null)
  const [modifyReq, setModifyReq] = useState<BlockRequest | null>(null)
  const [rejectReq, setRejectReq] = useState<BlockRequest | null>(null)
  const [cpSatOpen, setCpSatOpen] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)

  // Initial bootstrap (unauthenticated allowed) & session restore
  useEffect(() => {
    api.bootstrap('ALL').then(setBootstrap).catch(console.error)
    const token = getStoredToken()
    if (token) {
      api
        .me()
        .then(setUser)
        .catch(() => {
          setStoredToken(null)
          setUser(null)
        })
    }
  }, [])

  const loadOperationalData = useCallback(async () => {
    if (!user) return
    try {
      const [reqs, exec, notifs, ledg] = await Promise.all([
        api.listRequests({ zone: selectedZone }),
        api.getAnalytics(selectedZone),
        api.listNotifications(),
        api.listLedger(),
      ])
      setRequests(reqs)
      setAnalytics(exec)
      setNotifications(notifs)
      setLedger(ledg)
    } catch (err) {
      console.error('Sync failed:', err)
    }
  }, [user, selectedZone])

  useEffect(() => {
    loadOperationalData()
  }, [loadOperationalData])

  useRealtimeSync(Boolean(user), loadOperationalData)

  const handleLoginSuccess = (token: string, info: UserInfo) => {
    setStoredToken(token)
    setUser(info)
    setLoginRole(null)
    setActiveTab('demands')
  }

  const handleLogout = () => {
    setStoredToken(null)
    setUser(null)
    setRequests([])
    setNotifications([])
    setLedger([])
    setLedgerVerification(null)
    setMemoReq(null)
    setCloseReq(null)
    setImpactReq(null)
    setRulesReq(null)
    setModifyReq(null)
    setRejectReq(null)
    setCpSatOpen(false)
    setChatOpen(false)
  }

  const handleApprove = async (req: BlockRequest) => {
    try {
      await api.approveRequest(req.requestCode)
      await loadOperationalData()
    } catch (err) {
      console.error('Approval failed:', err)
    }
  }

  const handleJumpToRequest = (requestCode: string) => {
    const found = requests.find((r) => r.requestCode === requestCode)
    if (found) {
      setActiveTab('demands')
      setMemoReq(found)
    }
  }

  const handleVerifyLedger = async () => {
    const res = await api.verifyLedger()
    setLedgerVerification(res)
  }

  const zones = bootstrap?.zones ?? [
    { code: 'ALL', label: '🇮🇳 All India (Pan-India Unified View)', division: 'Pan-India Control' },
    { code: 'NR', label: 'Northern Railway (NR) - Delhi Division (DLI)', division: 'Delhi (DLI)' },
    { code: 'WR', label: 'Western Railway (WR) - Mumbai Central (MMCT)', division: 'Mumbai Central (MMCT)' },
    { code: 'CR', label: 'Central Railway (CR) - Pune Division (PA)', division: 'Pune (PA)' },
    { code: 'ER', label: 'Eastern Railway (ER) - Sealdah Division (SDAH)', division: 'Sealdah (SDAH)' },
    { code: 'SR', label: 'Southern Railway (SR) - Chennai Division (MAS)', division: 'Chennai (MAS)' },
  ]

  if (!user) {
    return (
      <>
        <LandingGateway
          zones={zones}
          selectedZone={selectedZone}
          onZoneChange={setSelectedZone}
          onOpenLogin={setLoginRole}
        />
        {loginRole && (
          <LoginModal role={loginRole} onClose={() => setLoginRole(null)} onSuccess={handleLoginSuccess} />
        )}
      </>
    )
  }

  return (
    <ConsoleShell
      user={user}
      zones={zones}
      selectedZone={selectedZone}
      onZoneChange={setSelectedZone}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      notifications={notifications}
      onMarkAllRead={async () => {
        await api.markAllNotificationsRead()
        loadOperationalData()
      }}
      onClearNotifications={async () => {
        await api.clearNotifications()
        loadOperationalData()
      }}
      onJumpToRequest={handleJumpToRequest}
      onLogout={handleLogout}
      crisIngest={bootstrap?.crisIngest ?? { TMS: 180, SMMS: 79, TDMS: 91, COA: 500 }}
    >
      {activeTab === 'demands' &&
        (user.role === 'CTL' ? (
          <ControllerDashboard
            selectedZone={selectedZone}
            requests={requests}
            sections={bootstrap?.sections ?? []}
            analytics={analytics}
            crisIngest={
              bootstrap?.crisIngest ?? { TMS: 180, SMMS: 79, TDMS: 91, COA: 500, syncedAt: new Date().toISOString() }
            }
            onApprove={handleApprove}
            onOpenRules={setRulesReq}
            onOpenModify={setModifyReq}
            onReject={setRejectReq}
            onCloseBlock={setCloseReq}
            onViewMemo={setMemoReq}
            onInspectImpact={setImpactReq}
            onOpenCpSat={() => setCpSatOpen(true)}
            onOpenChat={() => setChatOpen(true)}
            onClearAll={async () => {
              await api.clearAllRequests()
              loadOperationalData()
            }}
            onResetDemo={async () => {
              await api.resetDemoRequests()
              loadOperationalData()
            }}
          />
        ) : (
          <OfficerDashboard
            user={user}
            selectedZone={selectedZone}
            requests={requests}
            sections={bootstrap?.sections ?? []}
            defects={bootstrap?.defects ?? []}
            onRefresh={loadOperationalData}
            onViewMemo={setMemoReq}
            onCloseBlock={setCloseReq}
            onInspectImpact={setImpactReq}
          />
        ))}

      {activeTab === 'analytics' && (
        <LiveAnalyticsLineMap
          selectedZone={selectedZone}
          analytics={analytics}
          requests={requests}
          sections={bootstrap?.sections ?? []}
          onInspectRequest={setMemoReq}
        />
      )}

      {activeTab === 'gantt' && <GanttChartView requests={requests} onInspectImpact={setImpactReq} />}

      {activeTab === 'string' && (
        <StringChartView
          stations={bootstrap?.mareyStations ?? []}
          trains={bootstrap?.mareyTrains ?? []}
          requests={requests}
          onInspectImpact={setImpactReq}
        />
      )}

      {activeTab === 'ledger' && (
        <IntegrityLedgerView
          entries={ledger}
          verification={ledgerVerification}
          onVerify={handleVerifyLedger}
        />
      )}

      {/* Modals */}
      {memoReq && (
        <OfficialMemoModal
          req={memoReq}
          userRole={user.role}
          onClose={() => setMemoReq(null)}
          onTriggerCloseBlock={setCloseReq}
          onTriggerControllerAction={setModifyReq}
        />
      )}
      {closeReq && (
        <SafetyCheckoutModal
          req={closeReq}
          onClose={() => setCloseReq(null)}
          onCompleted={() => {
            setCloseReq(null)
            loadOperationalData()
          }}
        />
      )}
      {impactReq && <AffectedTrainsModal req={impactReq} onClose={() => setImpactReq(null)} />}
      {cpSatOpen && (
        <CpSatModal
          selectedZone={selectedZone}
          onClose={() => setCpSatOpen(false)}
          onPublished={() => {
            setCpSatOpen(false)
            loadOperationalData()
          }}
        />
      )}
      {rulesReq && (
        <RulesEngineModal
          req={rulesReq}
          allRequests={requests}
          onClose={() => setRulesReq(null)}
          onUpdated={() => {
            setRulesReq(null)
            loadOperationalData()
          }}
        />
      )}
      {modifyReq && (
        <ModifySanctionModal
          req={modifyReq}
          onClose={() => setModifyReq(null)}
          onSaved={() => {
            setModifyReq(null)
            loadOperationalData()
          }}
        />
      )}
      {rejectReq && (
        <RejectModal
          req={rejectReq}
          onClose={() => setRejectReq(null)}
          onRejected={() => {
            setRejectReq(null)
            loadOperationalData()
          }}
        />
      )}
      {chatOpen && <SaarthiChatWidget selectedZone={selectedZone} onClose={() => setChatOpen(false)} />}
    </ConsoleShell>
  )
}

export default App
