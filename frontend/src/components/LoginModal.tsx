import React, { useState } from 'react'
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles, X } from 'lucide-react'
import { api } from '../api/client'
import { Role, UserInfo } from '../types/railsetu'

interface Props {
  role: Role
  onClose: () => void
  onSuccess: (token: string, user: UserInfo) => void
}

const ROLE_META: Record<Role, { title: string; subtitle: string; demoUser: string; demoPass: string; placeholder: string }> = {
  ENG: {
    title: 'Engineering Department Portal - Secure Login',
    subtitle: 'Engineering (P-Way)',
    demoUser: 'eng',
    demoPass: 'eng@1234',
    placeholder: 'eng',
  },
  ST: {
    title: 'S&T Department Portal - Secure Login',
    subtitle: 'S&T (Signalling & Telecom)',
    demoUser: 'st',
    demoPass: 'st@1234',
    placeholder: 'st',
  },
  TRD: {
    title: 'TRD Department Portal - Secure Login',
    subtitle: 'TRD (Traction & 25kV OHE)',
    demoUser: 'trd',
    demoPass: 'trd@1234',
    placeholder: 'trd',
  },
  CTL: {
    title: 'Main Control Console - Secure Login',
    subtitle: 'Main Control - Section Controller',
    demoUser: 'admin',
    demoPass: 'admin@1234',
    placeholder: 'admin',
  },
}

export const LoginModal: React.FC<Props> = ({ role, onClose, onSuccess }) => {
  const meta = ROLE_META[role]
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleAutoFill = () => {
    setUsername(meta.demoUser)
    setPassword(meta.demoPass)
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.login(username.trim(), password)
      if (res.user.role !== role) {
        setError(`Account "${res.user.username}" belongs to ${res.user.department}, not ${meta.subtitle}.`)
        setLoading(false)
        return
      }
      onSuccess(res.token, res.user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
        <div className="bg-[#001B44] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-amber-300 font-bold">
              INDIAN RAILWAYS CONTROL ACCESS GATEWAY
            </div>
            <h3 className="text-base font-bold mt-0.5">{meta.title}</h3>
            <p className="text-xs text-blue-200 mt-0.5">Authenticating for: {meta.subtitle}</p>
          </div>
          <button onClick={onClose} className="text-blue-200 hover:text-white p-1" aria-label="Close login">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {/* Auto Fill Demo Banner */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="text-xs text-emerald-900">
              <div className="font-bold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                Demo Portal Credentials Ready
              </div>
              <div className="text-[11px] text-emerald-700">Populate verified role ID & passcode</div>
            </div>
            <button
              type="button"
              onClick={handleAutoFill}
              className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
            >
              Auto Fill
            </button>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-xs rounded-lg px-3 py-2 font-medium">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Unique User ID *</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={meta.placeholder}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#000075]"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Password / Passcode * <span className="font-normal text-slate-400">(case-sensitive)</span>
            </label>
            <div className="relative">
              <input
                type={showPass ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#000075]"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-700"
                aria-label="Show password"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-[#000075] hover:bg-blue-950 text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 disabled:opacity-60"
          >
            <Lock className="w-4 h-4" />
            {loading ? 'Verifying Credentials...' : `Verify & Access ${meta.subtitle}`}
          </button>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Role-Checked Spring Security JWT Session
          </div>
        </form>
      </div>
    </div>
  )
}
