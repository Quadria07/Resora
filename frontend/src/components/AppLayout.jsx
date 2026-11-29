import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { LayoutDashboard, ClipboardList, Activity, Leaf, Calculator, BadgeCheck, ScrollText, LogOut, Menu, X, Globe } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { SUPPORTED_CURRENCIES } from '../lib/currency'
import Logo from './Logo'

const ROLE_LABELS = { applicant: 'MSME Applicant', reviewer: 'Financing Reviewer', admin: 'Administrator' }

const NAV = [
  ['/app', 'Dashboard', LayoutDashboard, true, ['applicant']],
  ['/app', 'Review queue', LayoutDashboard, true, ['reviewer', 'admin']],
  ['/app/assessment', 'Business assessment', ClipboardList, false, ['applicant']],
  ['/app/risk', 'Risk & context', Activity],
  ['/app/simulator', 'Savings simulator', Leaf, false, ['applicant']],
  ['/app/dscr', 'DSCR analysis', Calculator],
  ['/app/readiness', 'Financing readiness', BadgeCheck],
  ['/app/audit', 'Audit logs', ScrollText, false, ['reviewer', 'admin']],
]

function NavList({ user, onGo }) {
  return NAV.filter((n) => !n[4] || n[4].includes(user.role)).map(([to, label, Icon, end]) => (
    <NavLink key={to} to={to} end={end} onClick={onGo} className={({ isActive }) => `relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
      {({ isActive }) => (
        <>
          {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-xl bg-emerald-500/15 ring-1 ring-emerald-400/30" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <Icon size={18} className={`relative ${isActive ? 'text-emerald-400' : ''}`} />
          <span className="relative">{label}</span>
        </>
      )}
    </NavLink>
  ))
}

function CurrencySelector() {
  const { fx, currencyOverride, setDisplayCurrency } = useApp()
  return (
    <div className="mb-3 rounded-xl border border-white/10 bg-white/5 p-2.5">
      <label htmlFor="display-currency" className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <Globe size={12} /> Display currency
      </label>
      <select
        id="display-currency"
        value={currencyOverride}
        onChange={(e) => setDisplayCurrency(e.target.value)}
        className="w-full rounded-lg border border-white/10 bg-navy-900 px-2 py-1.5 text-xs font-semibold text-white"
      >
        <option value="AUTO">Auto ({fx.detected_currency || 'USD'})</option>
        {SUPPORTED_CURRENCIES.map((c) => (
          <option key={c.code} value={c.code}>{c.code} - {c.label.split(' (')[0]}</option>
        ))}
      </select>
    </div>
  )
}

export default function AppLayout() {
  const { user, logout, toast } = useApp()
  const [open, setOpen] = useState(false)
  const loc = useLocation()
  const nav = useNavigate()
  const out = () => { logout(); nav('/') }
  const Profile = () => (
    <div className="border-t border-white/10 pt-4">
      <CurrencySelector />
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-9 w-9 place-content-center rounded-full bg-emerald-500/20 font-bold text-emerald-300">{(user.name || 'U')[0].toUpperCase()}</span>
        <div className="min-w-0"><p className="truncate text-sm font-bold text-white">{user.name || user.email}</p><p className="text-xs text-slate-400">{ROLE_LABELS[user.role] || user.role}</p></div>
      </div>
      <button onClick={out} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-400 transition hover:bg-white/5 hover:text-white"><LogOut size={16} />Log out</button>
    </div>
  )

  return (
    <div className="min-h-screen bg-gradient-to-b from-navy-950 to-navy-900 lg:grid lg:grid-cols-[260px_1fr]">
      <motion.aside initial={{ x: -30, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.5 }} className="sticky top-0 hidden h-screen flex-col gap-1 border-r border-white/10 bg-navy-950/80 p-5 lg:flex">
        <div className="mb-6"><Logo to="/app" /></div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1"><NavList user={user} /></nav>
        <Profile />
      </motion.aside>

      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-navy-950/90 px-4 py-3 pt-[calc(0.75rem+env(safe-area-inset-top))] backdrop-blur lg:hidden">
        <Logo to="/app" />
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-white hover:bg-white/10"><Menu /></button>
      </header>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/60 lg:hidden" />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-1 bg-navy-950 p-5 lg:hidden">
              <div className="mb-5 flex items-center justify-between"><Logo to="/app" /><button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-white hover:bg-white/10"><X /></button></div>
              <nav aria-label="Main" className="flex flex-1 flex-col gap-1"><NavList user={user} onGo={() => setOpen(false)} /></nav>
              <Profile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-10">
        <motion.div key={loc.pathname} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}><Outlet /></motion.div>
      </main>

      <AnimatePresence>
        {toast && <motion.div role="status" initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }} className="fixed bottom-6 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-emerald-500 px-5 py-2.5 text-sm font-bold text-navy-950 shadow-xl">{toast}</motion.div>}
      </AnimatePresence>
    </div>
  )
}
