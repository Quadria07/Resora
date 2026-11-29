import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { RadialBar, RadialBarChart, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import { useApp } from '../context/AppContext'
import { compare, pct } from '../lib/finance'
import { Badge, Card, CountUp, Disclaimer, Page, PageHeader, fadeUp, levelTone, stagger } from '../components/ui'

const DOT = { Good: 'bg-emerald-500', Moderate: 'bg-amber-500', High: 'bg-red-500' }
const RISK_DOT = { Low: '🟢', Moderate: '🟡', High: '🔴' }

export default function Risk() {
  const { assessment: a } = useApp()
  const { before: m } = compare(a)
  const color = m.level === 'Low' ? '#10b981' : m.level === 'Moderate' ? '#f59e0b' : '#ef4444'
  const text = m.level === 'Low'
    ? `${a.name} shows a healthy cash flow position. Operating expenses use ${pct(m.expenseRatio)} of monthly revenue.`
    : m.level === 'Moderate'
      ? `${a.name} has a workable cash flow position, but operating expenses use ${pct(m.expenseRatio)} of monthly revenue and cash reserves cover ${m.reserveMonths.toFixed(1)} months of costs.`
      : `${a.name} is under financial pressure. Expenses use ${pct(m.expenseRatio)} of revenue and debt coverage is ${m.dscr == null ? 'unavailable' : m.dscr.toFixed(2) + 'x'}.`

  return (
    <Page>
      <PageHeader title="Financial risk analysis" subtitle="An estimate of financial distress risk, with the reasons behind it." />
      <Disclaimer>This is a risk estimate, not a guarantee that a business will or will not repay a loan. It is a transparent rule-based score today and is designed to be replaced by the machine learning model once the backend is connected.</Disclaimer>
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Card className="text-center">
          <h3 className="font-extrabold">Risk score</h3>
          <div className="relative mx-auto h-60 max-w-[260px]">
            <ResponsiveContainer><RadialBarChart innerRadius="72%" outerRadius="100%" data={[{ v: m.score }]} startAngle={210} endAngle={-30}><PolarAngleAxis type="number" domain={[0, 100]} tick={false} /><RadialBar dataKey="v" cornerRadius={20} background={{ fill: '#e2e8f0' }} fill={color} animationDuration={1500} /></RadialBarChart></ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center"><p className="text-5xl font-extrabold tabular-nums"><CountUp to={m.score} /><span className="text-xl text-slate-400">/100</span></p></div>
          </div>
          <Badge tone={levelTone[m.level]}>{RISK_DOT[m.level]} {m.level} risk</Badge>
          <p className="mt-4 text-left text-sm text-slate-600">{text}</p>
        </Card>
        <Card>
          <h3 className="mb-3 font-extrabold">What drives the score</h3>
          <motion.ul variants={stagger(0.1)} initial="hidden" animate="show" className="divide-y divide-slate-100">
            {m.factors.map(([name, status, detail]) => (
              <motion.li key={name} variants={fadeUp} className="flex items-center gap-4 py-3.5">
                <span className={`h-3 w-3 shrink-0 rounded-full ${DOT[status]}`} />
                <div className="min-w-0 flex-1"><p className="font-bold">{name}</p><p className="text-sm text-slate-500">{detail}</p></div>
                <Badge tone={levelTone[status]}>{status}</Badge>
              </motion.li>
            ))}
          </motion.ul>
          <p className="mt-4 text-xs text-slate-500">Revenue stability needs several months of history, so it is not scored in this prototype.</p>
          <Link to="/app/simulator" className="btn btn-primary mt-4">See how savings change this</Link>
        </Card>
      </div>
    </Page>
  )
}
