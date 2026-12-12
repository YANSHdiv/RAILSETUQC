import React, { useState } from 'react'
import {
  Bell,
  CheckCheck,
  FileSpreadsheet,
  GitGraph,
  LayoutDashboard,
  Link2,
  LogOut,
  Map as MapIcon,
  ShieldAlert,
  Train,
  Trash2,
  X,
} from 'lucide-react'
import { NavTab, NotificationEvent, UserInfo, ZoneOption } from '../types/railsetu'

interface Props {
  user: UserInfo
  zones: ZoneOption[]
  selectedZone: string
  onZoneChange: (zone: string) => void
  activeTab: NavTab
  onTabChange: (tab: NavTab) => void
  notifications: NotificationEvent[]
  onMarkAllRead: () => void
  onClearNotifications: () => void
  onJumpToRequest: (requestCode: string) => void
  onLogout: () => void
  crisIngest: { TMS: number; SMMS: number; TDMS: number; COA: number }
  children: React.ReactNode
}

const TABS: { id: NavTab; label: string; icon: React.ReactNode }[] = [
  { id: 'demands', label: 'Demand Management', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'analytics', label: 'Live Analytics & Line Map', icon: <MapIcon className="w-4 h-4" /> },
  { id: 'gantt', label: 'Gantt Chart', icon: <FileSpreadsheet className="w-4 h-4" /> },
  { id: 'string', label: 'String Chart', icon: <GitGraph className="w-4 h-4" /> },
  { id: 'ledger', label: 'Integrity Ledger', icon: <Link2 className="w-4 h-4" /> },
]

export const ConsoleShell: React.FC<Props> = ({
  user,
  zones,
  selectedZone,
  onZoneChange,
  activeTab,
  onTabChange,
  notifications,
  onMarkAllRead,
  onClearNotifications,
  onJumpToRequest,
  onLogout,
  crisIngest,
  children,
}) => {
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread'>('all')
  const [logoutModalOpen, setLogoutModalOpen] = useState(false)

  const unreadCount = notifications.filter((n) => !n.readFlag).length
  const visibleNotifs = notifFilter === 'unread' ? notifications.filter((n) => !n.readFlag) : notifications

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-800">
      {/* Top Bar + Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#000075] text-white shadow-md no-print">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Train className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight">RAILSETU</span>
                <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                  {user.department}
                </span>
              </div>
              <div className="text-[11px] text-blue-200">
                {user.displayName} ({user.designation}) • ID: {user.officerCode}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              value={selectedZone}
              onChange={(e) => onZoneChange(e.target.value)}
              aria-label="Zonal Railway Network"
              className="bg-[#00005a] text-white border border-blue-400/50 rounded-md px-2.5 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.label}
                </option>
              ))}
            </select>

            <button
              onClick={() => setNotifOpen(true)}
              aria-label="Open notifications"
              className="relative p-2 rounded-lg bg-[#00005a] hover:bg-blue-900 border border-blue-400/40"
            >
              <Bell className="w-4 h-4 text-amber-300" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setLogoutModalOpen(true)}
              className="px-3 py-1.5 rounded-lg bg-red-600/90 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* 5 Navigation Tabs */}
        <nav aria-label="Main Navigation" className="bg-[#00005a] border-t border-blue-900/90">
          <div className="max-w-7xl mx-auto px-4 flex overflow-x-auto">
            {TABS.map((t) => {
              const active = activeTab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => onTabChange(t.id)}
                  className={`px-4 py-2.5 text-xs font-bold flex items-center gap-2 border-b-2 whitespace-nowrap transition ${
                    active
                      ? 'border-amber-400 text-amber-300 bg-blue-950/80'
                      : 'border-transparent text-blue-200 hover:text-white hover:bg-blue-900/50'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              )
            })}
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-5">{children}</main>

      {/* CRIS Middleware Bar & Synthetic Disclaimer */}
      <footer className="mt-8 no-print">
        <div className="bg-[#001B44] text-blue-100 text-xs py-2 px-4 border-t border-blue-900">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">
              RAILSETU unified CRIS middleware layer · TMS: Connected ({crisIngest.TMS}) · COA: Synced ({crisIngest.COA}) · TDMS: Online ({crisIngest.TDMS}) · SMMS: Active ({crisIngest.SMMS})
            </span>
            <span className="text-emerald-300 font-mono text-[11px]">● SSE + 5s Polling Sync Active</span>
          </div>
        </div>
        <div className="bg-white border-t border-slate-200 text-slate-500 text-[11px] py-2 px-4 text-center">
          Demonstration build — all defect, timetable and corridor data is synthetic. Not for operational use.
        </div>
      </footer>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex justify-end">
          <div className="bg-white w-full max-w-md h-full shadow-2xl flex flex-col">
            <div className="bg-[#001B44] text-white px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold">Notification Center · Live Sync</h3>
                <p className="text-[11px] text-blue-200">{unreadCount} unread operational alerts</p>
              </div>
              <button onClick={() => setNotifOpen(false)} className="text-blue-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50">
              <div className="flex gap-1.5">
                <button
                  onClick={() => setNotifFilter('all')}
                  className={`px-2.5 py-1 rounded text-xs font-bold ${
                    notifFilter === 'all' ? 'bg-[#000075] text-white' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  All ({notifications.length})
                </button>
                <button
                  onClick={() => setNotifFilter('unread')}
                  className={`px-2.5 py-1 rounded text-xs font-bold ${
                    notifFilter === 'unread' ? 'bg-[#000075] text-white' : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  Unread ({unreadCount})
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onMarkAllRead}
                  className="text-[11px] text-blue-700 hover:underline font-semibold flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all as read
                </button>
                <button
                  onClick={onClearNotifications}
                  className="text-[11px] text-red-600 hover:underline font-semibold flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear all
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {visibleNotifs.length === 0 ? (
                <div className="text-center text-xs text-slate-400 py-12">No notifications in this view.</div>
              ) : (
                visibleNotifs.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-lg border p-3 ${
                      n.readFlag ? 'bg-white border-slate-200' : 'bg-blue-50/70 border-blue-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-xs font-bold text-slate-900">{n.title}</span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {new Date(n.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{n.message}</p>
                    {n.requestCode && (
                      <button
                        onClick={() => {
                          setNotifOpen(false)
                          onJumpToRequest(n.requestCode!)
                        }}
                        className="mt-2 text-[11px] font-bold text-[#000075] hover:underline"
                      >
                        Inspect & Open Request ({n.requestCode}) · Click to jump →
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Official Logout Modal */}
      {logoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-sm w-full overflow-hidden">
            <div className="bg-[#001B44] text-white px-5 py-3.5 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-300" />
              <h3 className="text-sm font-bold">Confirm Official Logout</h3>
            </div>
            <div className="p-5">
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to terminate your active <strong>{user.department}</strong> session ({user.displayName})?
              </p>
              <div className="mt-5 flex justify-end gap-2">
                <button
                  onClick={() => setLogoutModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setLogoutModalOpen(false)
                    onLogout()
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                >
                  Yes, Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
