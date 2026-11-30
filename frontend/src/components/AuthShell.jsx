import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { ShieldCheck, TrendingUp, Leaf } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../lib/currency'
import Logo from './Logo'
import { CountUp, fadeUp, stagger } from './ui'

export default function AuthShell({ title, subtitle, children }) {
  const { displayCurrency } = useApp()
  const fmt = (v) => formatCurrency(v, displayCurrency || 'NGN', 0)
  return (
    <div className="relative grid min-h-screen overflow-hidden bg-navy-950 lg:grid-cols-2">
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 animate-float rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-1/3 h-96 w-96 animate-float-slow rounded-full bg-sky-500/10 blur-3xl" />
      <motion.div variants={stagger(0.1)} initial="hidden" animate="show" className="relative hidden flex-col justify-between p-12 lg:flex">
        <Logo />
        <div>
          <motion.h2 variants={fadeUp} className="max-w-md text-4xl font-extrabold leading-tight tracking-tight text-white">See how lower costs make a loan easier to repay.</motion.h2>
          <motion.p variants={fadeUp} className="mt-4 max-w-md text-slate-400">Model fuel, electricity and material savings and watch your debt service coverage improve.</motion.p>
          <motion.div variants={fadeUp} className="mt-8 grid max-w-md grid-cols-2 gap-4">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"><TrendingUp className="mb-2 text-emerald-400" /><p className="text-2xl font-extrabold text-white"><CountUp to={2.22} format={(v) => v.toFixed(2) + 'x'} /></p><p className="text-xs text-slate-400">Example coverage after green savings</p></div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur"><Leaf className="mb-2 text-emerald-400" /><p className="text-2xl font-extrabold text-white"><CountUp to={9600} format={fmt} /></p><p className="text-xs text-slate-400">Illustrative yearly saving ({fmt(800)}/mo)</p></div>
          </motion.div>
        </div>
        <p className="flex items-center gap-2 text-xs text-slate-400"><ShieldCheck size={14} />Encrypted authentication &amp; role-based access. Decision support only.</p>
      </motion.div>
      <div className="relative grid place-content-center px-5 py-10">
        <div className="mb-6 lg:hidden"><Logo /></div>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }} className="w-full max-w-md rounded-3xl bg-white p-7 text-slate-900 shadow-2xl shadow-black/30 sm:p-9">
          <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mb-6 mt-1 text-sm text-slate-500">{subtitle}</p>
          {children}
        </motion.div>
        <Link to="/" className="mt-5 text-center text-sm text-slate-400 hover:text-white">Back to home</Link>
      </div>
    </div>
  )
}
