import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Menu, X, ClipboardList, Activity, Leaf, Calculator, BadgeCheck, ScrollText, ShieldCheck, TrendingUp, Banknote, Zap } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../lib/currency'
import Logo from '../components/Logo'
import { CountUp, fadeUp, stagger } from '../components/ui'

const FEATURES = [
  [ClipboardList, 'Structured MSME intake', 'Capture revenue, operating costs, debt obligations, and resource spend in one validated workflow.'],
  [Activity, 'Financial readiness scorecard', 'Transparent 0-to-100 readiness scoring with clear, itemized drivers behind every point.'],
  [Leaf, 'Resource savings simulator', 'Test fuel, electricity, and material reductions and watch cash flow respond in real time.'],
  [Calculator, 'DSCR & stress analysis', 'Compare baseline and post-upgrade debt coverage across Conservative, Base, and Stress cases.'],
  [BadgeCheck, 'Country benchmarks & context', 'Pair business metrics with World Bank Enterprise Surveys outage data and macro inclusion insights.'],
  [ScrollText, 'Reviewer workspace & audit trail', 'Documented review decisions backed by a SHA-256 hash-chained audit log.'],
]
const STEPS = [
  ['Capture your business baseline', 'Enter monthly revenue, operating expenses, existing debt service, and spend across fuel, power, and materials.'],
  ['Quantify savings & DSCR impact', 'See how proposed efficiency upgrades improve net cash flow, payback period, and debt service coverage.'],
  ['Prepare for financing review', 'Review a transparent readiness report with itemized score drivers, country benchmarks, and audit history.'],
]

export default function Landing() {
  const { user, displayCurrency } = useApp()
  const fmt = (v) => formatCurrency(v, displayCurrency || 'NGN', 0)
  const [open, setOpen] = useState(false)
  const links = [['#how', 'How it works'], ['#features', 'Features'], ['#benefits', 'Benefits']]
  const cta = user ? <Link to="/app" className="btn btn-primary">Open dashboard</Link> : <><Link to="/login" className="btn btn-ghost">Log in</Link><Link to="/register" className="btn btn-primary">Get started</Link></>

  return (
    <div className="overflow-x-hidden bg-navy-950">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-navy-950/80 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
          <Logo />
          <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-300 md:flex">{links.map(([h, l]) => <a key={h} href={h} className="transition hover:text-emerald-400">{l}</a>)}</nav>
          <div className="hidden items-center gap-3 md:flex">{cta}</div>
          <button className="rounded-lg p-2 text-white md:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>{open ? <X /> : <Menu />}</button>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-white/10 md:hidden">
              <div className="flex flex-col gap-1 px-5 py-4">
                {links.map(([h, l]) => <a key={h} href={h} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2.5 font-semibold text-slate-200 hover:bg-white/5">{l}</a>)}
                <div className="mt-2 flex gap-3">{cta}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <section className="relative px-5 pb-20 pt-32 md:pt-40">
        <div className="pointer-events-none absolute -right-20 top-10 h-[28rem] w-[28rem] animate-float rounded-full bg-emerald-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 top-72 h-96 w-96 animate-float-slow rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 lg:grid-cols-[1.1fr_1fr]">
          <motion.div variants={stagger(0.12)} initial="hidden" animate="show">
            <motion.p variants={fadeUp} className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-bold text-emerald-300"><Zap size={14} />MSME Financial &amp; Resource-Efficiency Platform</motion.p>
            <motion.h1 variants={fadeUp} className="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">Turn resource savings into <span className="bg-gradient-to-r from-emerald-300 via-emerald-500 to-teal-300 bg-[length:200%_auto] bg-clip-text text-transparent animate-shimmer">stronger financing readiness.</span></motion.h1>
            <motion.p variants={fadeUp} className="mt-5 max-w-xl text-lg text-slate-300">Measure your business&apos;s financial health, pinpoint energy and material cost savings, model debt-service coverage, and prepare transparent evidence for financing review.</motion.p>
            <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/app/assessment' : '/register'} className="btn btn-primary px-6 py-3 text-base">Assess my business <ArrowRight size={18} /></Link>
              <a href="#features" className="btn btn-ghost px-6 py-3 text-base">Explore platform</a>
            </motion.div>
            <motion.p variants={fadeUp} className="mt-5 flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={14} className="text-emerald-400" />Deterministic DSCR &amp; cashflow math · World Bank benchmarks · Role-based review trail</motion.p>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 40, rotate: 2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.3, ease: [0.2, 0.8, 0.2, 1] }} className="relative">
            <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }} className="rounded-3xl border border-slate-200/80 bg-white p-6 text-slate-900 shadow-2xl shadow-emerald-950/30">
              <div className="mb-4 flex items-center justify-between"><p className="font-extrabold">Sample MSME Assessment</p><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">Illustrative</span></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Monthly revenue</p><p className="text-xl font-extrabold tabular-nums"><CountUp to={25000} format={fmt} /></p></div>
                <div className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">Net operating cash flow</p><p className="text-xl font-extrabold tabular-nums"><CountUp to={6000} format={fmt} /></p></div>
              </div>
              <div className="mt-4 rounded-xl bg-navy-900 p-4 text-white">
                <div className="flex items-end justify-between gap-2"><div><p className="text-xs text-slate-400">Post-upgrade DSCR</p><p className="text-3xl font-extrabold tabular-nums text-emerald-400"><CountUp to={2.22} format={(v) => v.toFixed(2) + 'x'} /></p></div><p className="text-xs text-slate-300">from 1.96x ({fmt(800)}/mo saved)</p></div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><motion.div initial={{ width: 0 }} animate={{ width: '74%' }} transition={{ duration: 1.6, delay: 0.8 }} className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-300" /></div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section id="how" className="px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-10 text-3xl font-extrabold text-white md:text-4xl">How it works</motion.h2>
          <div className="grid gap-5 md:grid-cols-3">
            {STEPS.map(([t, d], i) => (
              <motion.div key={t} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.12, duration: 0.5 }} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <span className="mb-4 grid h-10 w-10 place-content-center rounded-full bg-emerald-500 font-extrabold text-navy-950">{i + 1}</span>
                <h3 className="mb-2 text-lg font-bold text-white">{t}</h3><p className="text-sm text-slate-400">{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="bg-navy-900 px-5 py-20">
        <div className="mx-auto max-w-6xl">
          <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-10 text-3xl font-extrabold text-white md:text-4xl">Everything needed for financing preparation</motion.h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([Icon, t, d], i) => (
              <motion.div key={t} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 3) * 0.1, duration: 0.5 }} whileHover={{ y: -6 }} className="rounded-2xl bg-white p-6 text-slate-900 shadow-xl shadow-black/20">
                <span className="mb-4 grid h-11 w-11 place-content-center rounded-xl bg-emerald-100 text-emerald-700"><Icon size={22} /></span>
                <h3 className="mb-1.5 text-lg font-extrabold">{t}</h3><p className="text-sm text-slate-600">{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="benefits" className="px-5 py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold text-white md:text-4xl">Lower operating waste. Strengthen repayment capacity.</h2>
            <p className="mt-4 max-w-lg text-slate-400">Resora translates efficiency upgrades into structured cashflow and DSCR evidence that MSMEs and financing reviewers can evaluate side by side.</p>
            <Link to={user ? '/app' : '/register'} className="btn btn-primary mt-6 px-6 py-3">Get started <ArrowRight size={18} /></Link>
          </div>
          <div className="grid grid-cols-2 gap-4">
            {[[TrendingUp, 'Clearer coverage', 'Compare baseline vs. post-upgrade DSCR'], [Banknote, 'Multi-currency ready', 'View local equivalents alongside original figures'], [ShieldCheck, 'Full provenance', 'Inputs, quotes, benchmarks, and projections labelled'], [ScrollText, 'Auditability', 'Every submission and decision recorded']].map(([Icon, t, d], i) => (
              <motion.div key={t} initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.1 }} className="rounded-2xl border border-white/10 bg-white/5 p-5"><Icon className="mb-3 text-emerald-400" /><p className="font-bold text-white">{t}</p><p className="mt-1 text-xs text-slate-400">{d}</p></motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 pb-20">
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mx-auto max-w-4xl rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-10 text-center text-navy-950 shadow-2xl shadow-emerald-900/40">
          <h2 className="text-3xl font-extrabold md:text-4xl">Prepare your next efficiency investment</h2>
          <p className="mx-auto mt-3 max-w-xl font-medium opacity-80">Create an MSME account or sign in to run your assessment and prepare your readiness report.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3"><Link to={user ? '/app/assessment' : '/register'} className="btn bg-navy-950 text-white hover:bg-navy-800">Get started</Link><Link to="/login" className="btn border border-navy-950/30 hover:bg-white/20">Sign in</Link></div>
        </motion.div>
      </section>

      <footer className="border-t border-white/10 px-5 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-slate-500 md:flex-row">
          <Logo /><p className="text-center">Resora provides financial and resource-efficiency decision support only; it does not approve or guarantee loans.</p>
        </div>
      </footer>
    </div>
  )
}
