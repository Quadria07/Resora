import { useEffect, useState } from 'react'
import { motion, animate } from 'framer-motion'
import { Eye, EyeOff } from 'lucide-react'

export const ease = [0.2, 0.8, 0.2, 1]
export const fadeUp = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }
export const stagger = (s = 0.08) => ({ hidden: {}, show: { transition: { staggerChildren: s, delayChildren: 0.05 } } })

export const Page = ({ children }) => <motion.div variants={stagger()} initial="hidden" animate="show">{children}</motion.div>

export const PageHeader = ({ title, subtitle, children }) => (
  <motion.div variants={fadeUp} className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-400">{subtitle}</p>}
    </div>
    {children}
  </motion.div>
)

export const Card = ({ children, className = '', hover, ...p }) => (
  <motion.div variants={fadeUp} whileHover={hover ? { y: -3 } : undefined} className={`rounded-2xl border border-slate-200/80 bg-white p-5 text-slate-900 shadow-[0_8px_28px_rgb(6,15,30,0.12)] transition-shadow sm:p-6 ${hover ? 'hover:shadow-[0_12px_36px_rgb(6,15,30,0.18)]' : ''} ${className}`} {...p}>{children}</motion.div>
)

export const Disclaimer = ({ children }) => (
  <motion.p variants={fadeUp} className="mb-5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-2.5 text-sm text-amber-100">
    {children || 'This is an assessment to support decisions. It is not a bank lending decision, and a risk estimate is not a guarantee of repayment.'}
  </motion.p>
)

const TONES = { emerald: 'bg-emerald-100 text-emerald-800', amber: 'bg-amber-100 text-amber-800', red: 'bg-red-100 text-red-700', slate: 'bg-slate-100 text-slate-700', blue: 'bg-sky-100 text-sky-800' }
export const levelTone = { Low: 'emerald', Good: 'emerald', Moderate: 'amber', High: 'red' }
export const Badge = ({ tone = 'slate', children }) => <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${TONES[tone]}`}>{children}</span>

export function CountUp({ to, format = (v) => Math.round(v).toLocaleString(), duration = 1.4 }) {
  const [v, setV] = useState(0)
  useEffect(() => { const c = animate(0, Number.isFinite(to) ? to : 0, { duration, ease: 'easeOut', onUpdate: setV }); return () => c.stop() }, [to, duration])
  return <>{format(v)}</>
}

export const Stat = ({ icon: Icon, label, children, tone = 'emerald', sub }) => (
  <Card hover className="relative overflow-hidden">
    <div className={`mb-3 grid h-10 w-10 place-content-center rounded-xl ${tone === 'emerald' ? 'bg-emerald-100 text-emerald-700' : tone === 'amber' ? 'bg-amber-100 text-amber-700' : tone === 'red' ? 'bg-red-100 text-red-700' : 'bg-sky-100 text-sky-700'}`}><Icon size={20} /></div>
    <p className="text-sm font-medium text-slate-500">{label}</p>
    <p className="mt-0.5 text-2xl font-extrabold tabular-nums tracking-tight">{children}</p>
    {sub && <p className="mt-1 text-xs text-slate-500">{sub}</p>}
  </Card>
)

export const Field = ({ id, label, error, hint, right, children, ...p }) => (
  <div className="mb-4">
    <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-700">{label}</label>
    <div className="relative">
      {children || <input id={id} className={`input ${right ? 'pr-11' : ''}`} aria-invalid={!!error} {...p} />}
      {right}
    </div>
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    <motion.p role="alert" initial={false} animate={error ? { opacity: 1, height: 'auto', x: [0, -6, 6, -3, 0] } : { opacity: 0, height: 0 }} className="overflow-hidden text-xs font-medium text-red-600">{error || ''}</motion.p>
  </div>
)

export function PasswordField({ id, label, error, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false)
  return (
    <Field id={id} label={label} error={error} type={show ? 'text' : 'password'} value={value} onChange={onChange} autoComplete={autoComplete}
      right={<button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>} />
  )
}

export const ChartTip = ({ active, payload, label, fmt }) =>
  active && payload?.length ? (
    <div className="rounded-lg bg-navy-900 px-3 py-2 text-xs text-white shadow-xl">
      {label && <p className="mb-1 font-bold">{label}</p>}
      {payload.map((p) => <p key={p.name}>{p.name}: <b>{fmt ? fmt(p.value) : p.value}</b></p>)}
    </div>
  ) : null
