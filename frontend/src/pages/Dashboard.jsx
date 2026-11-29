import { Link } from 'react-router-dom'
import { Wallet, Receipt, Banknote, ShieldCheck, Gauge, ArrowRight } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, RadialBar, RadialBarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PolarAngleAxis } from 'recharts'
import { useApp } from '../context/AppContext'
import { compare, money, times } from '../lib/finance'
import { Badge, Card, ChartTip, CountUp, Disclaimer, Page, PageHeader, Stat, levelTone } from '../components/ui'

const GREEN = '#10b981', NAVY = '#17335a', AMBER = '#f59e0b', RED = '#ef4444', SKY = '#38bdf8'
const cur = (v) => money(v)

export default function Dashboard() {
  const { assessment: a, assessments, selectAssessment, user } = useApp()
  const { before, after, monthlySavings } = compare(a)
  const est = monthlySavings || +a.potentialSavings
  const backendDscrBase = a.backendDetail?.dscr_baseline != null ? Number(a.backendDetail.dscr_baseline) : before.dscr
  const backendDscrPost = a.backendDetail?.dscr_post_base != null ? Number(a.backendDetail.dscr_post_base) : after.dscr
  const riskColor = before.level === 'Low' ? GREEN : before.level === 'Moderate' ? AMBER : RED
  const money0 = (v) => money(v)
  const rv = [{ name: 'Revenue', value: before.revenue, fill: GREEN }, { name: 'Expenses', value: before.expenses, fill: NAVY }, { name: 'Cash flow', value: before.cashFlow, fill: SKY }]
  const pie = [['Fuel', before.fuel, AMBER], ['Electricity', before.electricity, SKY], ['Materials', before.materials, GREEN], ['Other', Math.max(0, before.other), NAVY]].map(([name, value, fill]) => ({ name, value, fill }))
  const cf = [{ name: 'Before', 'Cash flow': Math.round(before.cashFlow) }, { name: 'After savings', 'Cash flow': Math.round(after.cashFlow) }]
  const proj = Array.from({ length: 12 }, (_, i) => ({ name: 'M' + (i + 1), Savings: Math.round(est * (i + 1)) }))

  return (
    <Page>
      <PageHeader title={`Hello, ${(user.name || 'there').split(' ')[0]}`} subtitle={`Financial overview for ${a.name} (${a.currency_code || 'NGN'}). Figures are monthly unless stated.`}>
        <div className="flex flex-wrap items-center gap-2">
          {assessments.length > 1 && (
            <select
              aria-label="Select assessment"
              className="input w-auto bg-white text-sm"
              value={a.id || ''}
              onChange={(e) => selectAssessment(e.target.value)}
            >
              {assessments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.business_name} ({item.status})
                </option>
              ))}
            </select>
          )}
          <Link to="/app/assessment" className="btn btn-primary">New assessment <ArrowRight size={16} /></Link>
        </div>
      </PageHeader>
      <Disclaimer />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat icon={Wallet} label="Monthly revenue"><CountUp to={before.revenue} format={(v) => money(v)} /></Stat>
        <Stat icon={Receipt} label="Operating expenses" tone="blue"><CountUp to={before.expenses} format={(v) => money(v)} /></Stat>
        <Stat icon={Banknote} label="Available cash flow"><CountUp to={before.cashFlow} format={(v) => money(v)} /></Stat>
        <Stat icon={ShieldCheck} label="Readiness score" tone="emerald" sub={a.backendDetail?.scorecard?.tier || before.level}>{a.backendDetail ? `${a.backendDetail.screening_score}/100` : before.level}</Stat>
        <Stat icon={Gauge} label="DSCR" sub={`After savings: ${times(backendDscrPost)}`}><CountUp to={backendDscrBase ?? 0} format={(v) => v.toFixed(2) + 'x'} /></Stat>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-extrabold">Revenue vs expenses</h3>
          <div className="h-64"><ResponsiveContainer><BarChart data={rv}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={40} /><Tooltip content={<ChartTip fmt={cur} />} cursor={{ fill: '#f1f5f9' }} /><Bar dataKey="value" name="Amount" radius={[8, 8, 0, 0]} animationDuration={1200}>{rv.map((r) => <Cell key={r.name} fill={r.fill} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Card>
        <Card>
          <h3 className="mb-3 font-extrabold">Expense breakdown</h3>
          <div className="grid h-64 grid-cols-[1fr_auto] items-center gap-2">
            <ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={3} animationDuration={1200}>{pie.map((p) => <Cell key={p.name} fill={p.fill} />)}</Pie><Tooltip content={<ChartTip fmt={cur} />} /></PieChart></ResponsiveContainer>
            <ul className="space-y-2 pr-2 text-sm">{pie.map((p) => <li key={p.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: p.fill }} />{p.name}<b className="ml-auto pl-3 tabular-nums">{money0(p.value)}</b></li>)}</ul>
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-extrabold">Monthly cash flow: before and after savings</h3>
          <div className="h-64"><ResponsiveContainer><BarChart data={cf}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={40} /><Tooltip content={<ChartTip fmt={cur} />} cursor={{ fill: '#f1f5f9' }} /><Bar dataKey="Cash flow" fill={GREEN} radius={[8, 8, 0, 0]} animationDuration={1200} /></BarChart></ResponsiveContainer></div>
          {!a.targets && <p className="mt-2 text-xs text-slate-500">Run the savings simulator and save a scenario to see the "after" value change.</p>}
        </Card>
        <Card>
          <h3 className="mb-1 font-extrabold">Risk overview</h3>
          <div className="relative h-56">
            <ResponsiveContainer><RadialBarChart innerRadius="70%" outerRadius="100%" data={[{ v: before.score }]} startAngle={210} endAngle={-30}><PolarAngleAxis type="number" domain={[0, 100]} tick={false} /><RadialBar dataKey="v" cornerRadius={20} background={{ fill: '#e2e8f0' }} fill={riskColor} animationDuration={1400} /></RadialBarChart></ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center"><p className="text-4xl font-extrabold tabular-nums"><CountUp to={before.score} /></p><Badge tone={levelTone[before.level]}>{before.level} risk</Badge></div>
          </div>
          <div className="flex flex-wrap gap-2">{before.factors.map(([n, s]) => <Badge key={n} tone={levelTone[s]}>{n}: {s}</Badge>)}</div>
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Sustainability savings: 12-month projection</h3><Badge tone="emerald">{money(est)} a month · {money(est * 12)} a year</Badge></div>
          <div className="h-64"><ResponsiveContainer><AreaChart data={proj}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.5} /><stop offset="100%" stopColor={GREEN} stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={40} /><Tooltip content={<ChartTip fmt={cur} />} /><Area type="monotone" dataKey="Savings" stroke={GREEN} strokeWidth={3} fill="url(#g)" animationDuration={1600} /></AreaChart></ResponsiveContainer></div>
          <p className="text-xs text-slate-500">{monthlySavings ? 'Based on your saved simulator scenario.' : 'Based on the estimated savings you entered in the assessment.'} Projection assumes the same saving every month.</p>
        </Card>
      </div>
    </Page>
  )
}
