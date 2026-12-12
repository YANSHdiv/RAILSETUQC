import React, { useEffect, useState } from 'react'
import { Train, ShieldCheck, Wrench, Radio, Zap, SlidersHorizontal, PhoneCall, Mail, MapPin, LogIn } from 'lucide-react'
import { Role, ZoneOption } from '../types/railsetu'

interface Props {
  zones: ZoneOption[]
  selectedZone: string
  onZoneChange: (zone: string) => void
  onOpenLogin: (role: Role) => void
}

const PORTAL_CARDS: {
  role: Role
  hindiTitle: string
  title: string
  description: string
  borderClass: string
  headerGradient: string
  buttonGradient: string
  ringClass?: string
  icon: React.ReactNode
}[] = [
  {
    role: 'ENG',
    hindiTitle: 'इंजीनियरिंग विभाग (पी-वे)',
    title: 'Engineering Department (P-Way)',
    description:
      'File track maintenance block requisitions (BCM, CSM, USFD); isolated visibility to ENG only; strictly ZERO Approval Authority (Railway Board Rule).',
    borderClass: 'border-blue-300 hover:border-blue-500',
    headerGradient: 'from-blue-900 via-blue-800 to-blue-950',
    buttonGradient: 'from-[#000075] to-blue-900 hover:from-blue-900 hover:to-blue-950',
    icon: <Wrench className="w-6 h-6 text-amber-300 shrink-0" />,
  },
  {
    role: 'ST',
    hindiTitle: 'सिग्नल एवं दूरसंचार विभाग',
    title: 'S&T (Signalling & Telecom)',
    description:
      'Submit interlocking, point overhaul & axle counter requisitions; isolated visibility to S&T only; strictly ZERO Approval Authority.',
    borderClass: 'border-emerald-300 hover:border-emerald-500',
    headerGradient: 'from-emerald-900 via-emerald-800 to-emerald-950',
    buttonGradient: 'from-emerald-800 to-emerald-950 hover:from-emerald-700 hover:to-emerald-900',
    icon: <Radio className="w-6 h-6 text-emerald-300 shrink-0" />,
  },
  {
    role: 'TRD',
    hindiTitle: 'विद्युत कर्षण वितरण विभाग',
    title: 'TRD (Traction & 25kV OHE)',
    description:
      'Apply for 25kV AC OHE Power Block & PTW Clearances; isolated visibility to TRD only; strictly ZERO Approval Authority.',
    borderClass: 'border-amber-300 hover:border-amber-500',
    headerGradient: 'from-amber-900 via-amber-800 to-amber-950',
    buttonGradient: 'from-amber-700 to-amber-900 hover:from-amber-600 hover:to-amber-800',
    icon: <Zap className="w-6 h-6 text-amber-200 shrink-0" />,
  },
  {
    role: 'CTL',
    hindiTitle: 'मुख्य नियंत्रण कक्ष (प्रशासक)',
    title: 'Main Control - Section Controller',
    description:
      'Cross-department total visibility (ENG, S&T, TRD); exclusive authority to Approve, Time-Trim, or Reject requests; AI CP-SAT Corridor Bundling & Caution Order Issuance.',
    borderClass: 'border-purple-300 hover:border-purple-500',
    headerGradient: 'from-purple-950 via-purple-900 to-[#00005a]',
    buttonGradient: 'from-purple-900 to-[#000075] hover:from-purple-800 hover:to-blue-950',
    ringClass: 'ring-1 ring-purple-200',
    icon: <SlidersHorizontal className="w-6 h-6 text-amber-300 shrink-0" />,
  },
]

export const LandingGateway: React.FC<Props> = ({ zones, selectedZone, onZoneChange, onOpenLogin }) => {
  const [clock, setClock] = useState('')

  useEffect(() => {
    const update = () => {
      const now = new Date()
      const d = now.toLocaleDateString('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      const t = now.toLocaleTimeString('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour12: false,
      })
      setClock(`${d} • ${t} IST`)
    }
    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [])

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f6f9] text-slate-800">
      {/* Top Government Bar */}
      <div className="bg-[#00005a] border-b border-[#000085] text-slate-200 text-xs px-4 py-1.5">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium tracking-wide">
            भारत सरकार • रेल मंत्रालय | GOVERNMENT OF INDIA • MINISTRY OF RAILWAYS • PAN-INDIA FOIS PORTAL
          </span>
          <span className="font-mono text-amber-300 font-semibold">{clock}</span>
        </div>
      </div>

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#000075] text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Train className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-widest text-amber-300 font-semibold">
                भारतीय रेल • INDIAN RAILWAYS
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">RAILSETU</h1>
              <p className="text-xs text-blue-100">
                भारतीय रेल स्वचालित ब्लॉक नियोजन एवं गलियारा अनुरक्षण प्रणाली | AI Corridor Block Planning System
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-1">
            <label className="text-[10px] uppercase tracking-wider text-blue-200 font-semibold">
              Switch Active Zonal Railway Network
            </label>
            <select
              value={selectedZone}
              onChange={(e) => onZoneChange(e.target.value)}
              className="bg-[#00005a] text-white border border-blue-400/50 rounded-md px-3 py-1.5 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scrolling Ticker */}
        <div className="bg-gradient-to-r from-amber-500 via-amber-400 to-amber-600 text-slate-950 text-xs font-semibold py-1 overflow-hidden border-t border-amber-300">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-3">
            <span className="bg-[#00005a] text-amber-300 px-2 py-0.5 rounded text-[10px] font-bold shrink-0">
              सूचना / BULLETIN
            </span>
            <div className="overflow-hidden flex-1">
              <div className="marquee-track">
                <span className="mr-16">
                  🚆 RAILSETU ACTIVE: Automated Line Clearance &amp; Maintenance Optimizer • Operating across NR, WR, CR, ER, and SR Zonal Networks • Live operational synchronization &amp; safety clearances online.
                </span>
                <span className="mr-16">
                  🚆 RAILSETU ACTIVE: Automated Line Clearance &amp; Maintenance Optimizer • Operating across NR, WR, CR, ER, and SR Zonal Networks • Live operational synchronization &amp; safety clearances online.
                </span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-[#000075] text-xs font-bold border border-blue-200 mb-3">
            <ShieldCheck className="w-4 h-4" />
            INDIAN RAILWAYS · CORRIDOR BLOCK PLANNING
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            रेलसेतु पोर्टल | RAILSETU PORTAL
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            विभागीय लॉगिन पोर्टल | Authorized Department Consoles
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PORTAL_CARDS.map((card) => (
            <div
              key={card.role}
              className={`bg-white rounded-xl border ${card.borderClass} ${card.ringClass || ''} shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden`}
            >
              <div className={`bg-gradient-to-r ${card.headerGradient} text-white px-4 py-3.5 min-h-[78px] flex items-center gap-3`}>
                <div className="p-2 rounded-lg bg-white/10">{card.icon}</div>
                <div>
                  <div className="text-[11px] text-amber-300 font-semibold">{card.hindiTitle}</div>
                  <div className="text-sm font-bold leading-snug">{card.title}</div>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-2">
                    <span className="uppercase tracking-wide">Access Scope & Authority</span>
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      Security Standard 4.1
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.description}</p>
                </div>

                <button
                  onClick={() => onOpenLogin(card.role)}
                  className={`w-full py-2.5 px-3 rounded-lg bg-gradient-to-r ${card.buttonGradient} text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 shadow-sm transition`}
                >
                  <LogIn className="w-4 h-4" />
                  लॉग इन करें / LOG IN TO PORTAL
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Helpline Directory */}
        <section className="mt-10 bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-sm font-bold text-[#000075] mb-3">
            आपातकालीन सहायता एवं नियंत्रण कक्ष निर्देशिका | Railway Helpline & Control Directory
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs text-slate-600">
            <div className="flex items-start gap-2.5">
              <PhoneCall className="w-4 h-4 text-[#000075] mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-slate-800">Delhi Division Control Room</div>
                <div>011-23340000 · Direct Rly: 51200</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-slate-800">Emergency Rail Helpline</div>
                <div>Dial 139 (24x7 Safety Desk)</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#000075] mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-slate-800">FOIS / CRIS Support</div>
                <div>fois-support@railnet.gov.in</div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#000075] mt-0.5 shrink-0" />
              <div>
                <div className="font-semibold text-slate-800">Safety Audit Directorate</div>
                <div>Baroda House, New Delhi 110001</div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 text-slate-500 text-xs py-3 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>RAILSETU · Indian Railways AI Corridor Block Planning System</span>
          <span>Demonstration build — all defect, timetable and corridor data is synthetic. Not for operational use.</span>
        </div>
      </footer>
    </div>
  )
}
