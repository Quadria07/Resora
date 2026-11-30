import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Wallet, Receipt, Banknote, ShieldCheck, Gauge, ArrowRight, Edit3, ClipboardList, CheckCircle2, Clock, XCircle } from 'lucide-react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, RadialBar, RadialBarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, PolarAngleAxis } from 'recharts'
import { useApp } from '../context/AppContext'
import { compare, times } from '../lib/finance'
import { formatCurrency } from '../lib/currency'
import { Badge, Card, ChartTip, CountUp, Disclaimer, Page, PageHeader, Stat, levelTone } from '../components/ui'

const GREEN = '#10b981', NAVY = '#17335a', AMBER = '#f59e0b', RED = '#ef4444', SKY = '#38bdf8'

const STATUS_TONE = { SUBMITTED: 'blue', NEEDS_INFO: 'amber', RECOMMENDED: 'emerald', DECLINED: 'red' }

function ReviewerDashboard({ user, assessments, loading, selectAssessment, formatMoney }) {
  const nav = useNavigate()
  const [filter, setFilter] = useState('ALL')

  const pendingCount = assessments.filter((x) => x.status === 'SUBMITTED' || x.status === 'NEEDS_INFO').length
  const recCount = assessments.filter((x) => x.status === 'RECOMMENDED').length
  const decCount = assessments.filter((x) => x.status === 'DECLINED').length
  const filtered = filter === 'ALL' ? assessments : assessments.filter((x) => x.status === filter)

  const openReview = async (id) => {
    await selectAssessment(id)
    nav('/app/readiness')
  }

  return (
    <Page>
      <PageHeader
        title={`Reviewer Queue · ${(user.name || 'Reviewer').split(' ')[0]}`}
        subtitle="Inspect submitted MSME assessments, verify DSCR stress scenarios, and record documented decisions."
      />
      <Disclaimer>
        Reviewers evaluate cashflow affordability, resource savings provenance, and readiness drivers. Decisions are appended to the SHA-256 audit log.
      </Disclaimer>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={ClipboardList} label="Total Applications" tone="blue"><CountUp to={assessments.length} /></Stat>
        <Stat icon={Clock} label="Pending Review" tone="amber"><CountUp to={pendingCount} /></Stat>
        <Stat icon={CheckCircle2} label="Recommended" tone="emerald"><CountUp to={recCount} /></Stat>
        <Stat icon={XCircle} label="Declined" tone="red"><CountUp to={decCount} /></Stat>
      </div>

      <Card className="mt-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-900">Submitted MSME Applications</h2>
          <div className="flex flex-wrap gap-1.5">
            {['ALL', 'SUBMITTED', 'NEEDS_INFO', 'RECOMMENDED', 'DECLINED'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  filter === st ? 'bg-navy-950 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading submitted applications...</p>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No assessments match the selected status filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr>
                  <th className="th">Business</th>
                  <th className="th">Country</th>
                  <th className="th text-right">Est. Monthly Savings</th>
                  <th className="th text-right">Baseline DSCR</th>
                  <th className="th text-right">Post-Upgrade DSCR</th>
                  <th className="th text-right">Readiness</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const sav = formatMoney(item.total_monthly_savings_minor / 100, item.currency_code)
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="td">
                        <p className="font-bold text-slate-900">{item.business_name}</p>
                        <p className="text-xs text-slate-500">{item.sector}</p>
                      </td>
                      <td className="td">{item.country_iso3}</td>
                      <td className="td text-right font-mono font-semibold tabular-nums">
                        {sav.primary}
                        {sav.converted && <span className="block text-[11px] text-slate-400">≈ {sav.converted}</span>}
                      </td>
                      <td className="td text-right font-mono tabular-nums">{times(item.dscr_baseline != null ? Number(item.dscr_baseline) : null)}</td>
                      <td className="td text-right font-mono font-bold tabular-nums text-emerald-700">{times(item.dscr_post_base != null ? Number(item.dscr_post_base) : null)}</td>
                      <td className="td text-right font-mono tabular-nums">{item.screening_score}/100</td>
                      <td className="td"><Badge tone={STATUS_TONE[item.status] || 'slate'}>{item.status.replace('_', ' ')}</Badge></td>
                      <td className="td text-right">
                        <button type="button" onClick={() => openReview(item.id)} className="btn btn-outline px-3 py-1.5 text-xs">
                          Open Review <ArrowRight size={14} />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default function Dashboard() {
  const { assessment: a, assessments, selectAssessment, user, loading, fx, displayCurrency, formatMoney } = useApp()

  if (user && (user.role === 'reviewer' || user.role === 'admin')) {
    return (
      <ReviewerDashboard
        user={user}
        assessments={assessments}
        loading={loading}
        selectAssessment={selectAssessment}
        formatMoney={formatMoney}
      />
    )
  }

  if (loading && !a) {
    return (
      <Page>
        <Card className="p-10 text-center text-slate-600">Loading your assessments from Resora...</Card>
      </Page>
    )
  }

  if (!a) {
    return (
      <Page>
        <PageHeader title={`Hello, ${(user.name || 'there').split(' ')[0]}`} subtitle="You have not submitted an MSME assessment yet." />
        <Card className="p-8 text-center">
          <ClipboardList className="mx-auto mb-3 text-emerald-600" size={36} />
          <h2 className="text-xl font-extrabold text-slate-900">Start your first resource-efficiency assessment</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            Enter your business revenue, operating expenses, and energy/material costs to calculate projected savings, DSCR affordability, and financing readiness.
          </p>
          <Link to="/app/assessment" className="btn btn-primary mt-5 inline-flex">Create assessment <ArrowRight size={16} /></Link>
        </Card>
      </Page>
    )
  }

  const origCcy = a.currency_code || 'NGN'
  const cur = (v) => formatCurrency(v, origCcy, 0)
  const { before, after, monthlySavings } = compare(a)
  const est = a.backendDetail ? a.backendDetail.total_monthly_savings_minor / 100 : (monthlySavings || +a.potentialSavings)
  const backendDscrBase = a.backendDetail?.dscr_baseline != null ? Number(a.backendDetail.dscr_baseline) : before.dscr
  const backendDscrPost = a.backendDetail?.dscr_post_base != null ? Number(a.backendDetail.dscr_post_base) : after.dscr
  const displayScore = a.backendDetail ? a.backendDetail.screening_score : before.score
  const riskColor = displayScore >= 75 ? GREEN : displayScore >= 50 ? AMBER : RED

  const revFmt = formatMoney(before.revenue, origCcy)
  const expFmt = formatMoney(before.expenses, origCcy)
  const cfFmt = formatMoney(before.cashFlow, origCcy)

  const canEdit = user.role === 'applicant' && a.backendDetail && ['SUBMITTED', 'NEEDS_INFO'].includes(a.backendDetail.status)

  const rv = [{ name: 'Revenue', value: before.revenue, fill: GREEN }, { name: 'Expenses', value: before.expenses, fill: NAVY }, { name: 'Cash flow', value: before.cashFlow, fill: SKY }]
  const pie = [['Fuel', before.fuel, AMBER], ['Electricity', before.electricity, SKY], ['Materials', before.materials, GREEN], ['Other', Math.max(0, before.other), NAVY]].map(([name, value, fill]) => ({ name, value, fill }))
  const cf = [{ name: 'Before', 'Cash flow': Math.round(before.cashFlow) }, { name: 'After savings', 'Cash flow': Math.round(before.cashFlow + est) }]
  const proj = Array.from({ length: 12 }, (_, i) => ({ name: 'M' + (i + 1), Savings: Math.round(est * (i + 1)) }))

  return (
    <Page>
      <PageHeader title={`Hello, ${(user.name || 'there').split(' ')[0]}`} subtitle={`Financial overview for ${a.name} (Original currency: ${origCcy}).`}>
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
          {canEdit && (
            <Link to={`/app/assessment?edit=${a.id}`} className="btn btn-ghost"><Edit3 size={15} />Edit</Link>
          )}
          <Link to="/app/assessment" className="btn btn-primary">New assessment <ArrowRight size={16} /></Link>
        </div>
      </PageHeader>
      <Disclaimer />

      {displayCurrency !== origCcy && (
        <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900">
          {fx.available && revFmt.rate ? (
            <span>
              <strong>Display Currency ({displayCurrency}):</strong> Original figures in <strong>{origCcy}</strong> remain authoritative. Indicative conversion uses live rate 1 {origCcy} = {revFmt.rate.toFixed(6)} {displayCurrency} ({fx.source}, updated {fx.updated_at}).
            </span>
          ) : (
            <span>{fx.message || 'Live exchange rates are temporarily unavailable. Showing original assessment currency.'}</span>
          )}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat icon={Wallet} label="Monthly revenue" sub={revFmt.converted ? `≈ ${revFmt.converted}` : undefined}><CountUp to={before.revenue} format={cur} /></Stat>
        <Stat icon={Receipt} label="Operating expenses" tone="blue" sub={expFmt.converted ? `≈ ${expFmt.converted}` : undefined}><CountUp to={before.expenses} format={cur} /></Stat>
        <Stat icon={Banknote} label="Available cash flow" sub={cfFmt.converted ? `≈ ${cfFmt.converted}` : undefined}><CountUp to={before.cashFlow} format={cur} /></Stat>
        <Stat icon={ShieldCheck} label="Readiness score" tone={displayScore >= 75 ? 'emerald' : displayScore >= 50 ? 'amber' : 'red'} sub={a.backendDetail?.scorecard?.tier || before.level}>{a.backendDetail ? `${a.backendDetail.screening_score}/100` : before.level}</Stat>
        <Stat icon={Gauge} label="Post-Upgrade DSCR" sub={`Baseline (existing debt): ${times(backendDscrBase)}`}><CountUp to={backendDscrPost ?? 0} format={(v) => v.toFixed(2) + 'x'} /></Stat>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-extrabold">Revenue vs expenses ({origCcy})</h3>
          <div className="h-64"><ResponsiveContainer><BarChart data={rv}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={46} /><Tooltip content={<ChartTip fmt={cur} />} cursor={{ fill: '#f1f5f9' }} /><Bar dataKey="value" name="Amount" radius={[8, 8, 0, 0]} animationDuration={900}>{rv.map((r) => <Cell key={r.name} fill={r.fill} />)}</Bar></BarChart></ResponsiveContainer></div>
        </Card>
        <Card>
          <h3 className="mb-3 font-extrabold">Expense breakdown ({origCcy})</h3>
          <div className="grid h-64 grid-cols-[1fr_auto] items-center gap-2">
            <ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="88%" paddingAngle={3} animationDuration={900}>{pie.map((p) => <Cell key={p.name} fill={p.fill} />)}</Pie><Tooltip content={<ChartTip fmt={cur} />} /></PieChart></ResponsiveContainer>
            <ul className="space-y-2 pr-2 text-sm">{pie.map((p) => <li key={p.name} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: p.fill }} />{p.name}<b className="ml-auto pl-3 tabular-nums">{cur(p.value)}</b></li>)}</ul>
          </div>
        </Card>
        <Card>
          <h3 className="mb-3 font-extrabold">Monthly cash flow: before and after savings ({origCcy})</h3>
          <div className="h-64"><ResponsiveContainer><BarChart data={cf}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={46} /><Tooltip content={<ChartTip fmt={cur} />} cursor={{ fill: '#f1f5f9' }} /><Bar dataKey="Cash flow" fill={GREEN} radius={[8, 8, 0, 0]} animationDuration={900} /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card>
          <h3 className="mb-1 font-extrabold">Readiness overview</h3>
          <div className="relative h-56">
            <ResponsiveContainer><RadialBarChart innerRadius="70%" outerRadius="100%" data={[{ v: displayScore }]} startAngle={210} endAngle={-30}><PolarAngleAxis type="number" domain={[0, 100]} tick={false} /><RadialBar dataKey="v" cornerRadius={20} background={{ fill: '#e2e8f0' }} fill={riskColor} animationDuration={1000} /></RadialBarChart></ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center text-center"><p className="text-4xl font-extrabold tabular-nums"><CountUp to={displayScore} /></p><Badge tone={displayScore >= 75 ? 'emerald' : displayScore >= 50 ? 'amber' : 'red'}>{a.backendDetail?.scorecard?.tier || before.level}</Badge></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {a.backendDetail?.scorecard?.drivers
              ? a.backendDetail.scorecard.drivers.map((drv) => <Badge key={drv} tone="emerald">{drv}</Badge>)
              : before.factors.map(([n, s]) => <Badge key={n} tone={levelTone[s]}>{n}: {s}</Badge>)}
          </div>
        </Card>
        <Card className="lg:col-span-2">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold">Projected resource savings: 12-month horizon ({origCcy})</h3><Badge tone="emerald">{cur(est)} / month · {cur(est * 12)} / year</Badge></div>
          <div className="h-64"><ResponsiveContainer><AreaChart data={proj}><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={GREEN} stopOpacity={0.5} /><stop offset="100%" stopColor={GREEN} stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={46} /><Tooltip content={<ChartTip fmt={cur} />} /><Area type="monotone" dataKey="Savings" stroke={GREEN} strokeWidth={3} fill="url(#g)" animationDuration={1100} /></AreaChart></ResponsiveContainer></div>
          <p className="text-xs text-slate-500">Projected estimate from the Resora Resource-Efficiency Engine. Assumes consistent monthly operational savings.</p>
        </Card>
      </div>
    </Page>
  )
}
