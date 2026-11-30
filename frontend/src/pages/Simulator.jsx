import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Fuel, Zap, Package, RotateCcw, Save, Wand2 } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import { formatCurrency } from '../lib/currency'
import { evaluate, readiness, times } from '../lib/finance'
import { Badge, Card, ChartTip, CountUp, Disclaimer, Page, PageHeader } from '../components/ui'

const ITEMS = [['fuel', 'Fuel', Fuel], ['electricity', 'Electricity', Zap], ['materials', 'Materials', Package]]

function initialTargets(a, savedScenarios) {
  if (!a) return { fuel: 0, electricity: 0, materials: 0 }
  if (savedScenarios && savedScenarios.length > 0) {
    const latest = savedScenarios[0]
    return {
      fuel: Math.round(latest.fuel_spend_minor / 100),
      electricity: Math.round(latest.electricity_spend_minor / 100),
      materials: Math.round(latest.materials_spend_minor / 100),
    }
  }
  if (a.targets) return a.targets
  const totalRes = a.fuel + a.electricity + a.materials
  const ratio = totalRes > 0 ? Math.min(0.8, (a.potentialSavings || 0) / totalRes) : 0
  return {
    fuel: Math.round(a.fuel * (1 - ratio)),
    electricity: Math.round(a.electricity * (1 - ratio)),
    materials: Math.round(a.materials * (1 - ratio)),
  }
}

export default function Simulator() {
  const { assessment: a, savedScenarios, saveScenario, notify } = useApp()
  const [t, setT] = useState(() => initialTargets(a, savedScenarios))
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    setT(initialTargets(a, savedScenarios))
  }, [a?.id, savedScenarios?.[0]?.id])

  if (!a) {
    return (
      <Page>
        <PageHeader title="Green savings simulator" subtitle="Submit an assessment first to simulate resource savings." />
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">No active assessment selected.</p>
          <Link to="/app/assessment" className="btn btn-primary mt-4 inline-flex">Create assessment</Link>
        </Card>
      </Page>
    )
  }
  const origCcy = a.currency_code || 'NGN'
  const money = (v) => formatCurrency(v, origCcy, 0)
  const before = evaluate(a), after = evaluate(a, t)
  const baselineDscr = a.debtRepayment > 0 ? before.cashFlow / a.debtRepayment : null
  const afterDscr = after.debtService > 0 ? after.cashFlow / after.debtService : null
  const r0 = readiness({ ...before, dscr: baselineDscr }), r1 = readiness({ ...after, dscr: afterDscr })
  const total = a.fuel + a.electricity + a.materials
  const applyEstimate = () => { const k = total ? Math.min(1, a.potentialSavings / total) : 0; setT({ fuel: Math.round(a.fuel * (1 - k)), electricity: Math.round(a.electricity * (1 - k)), materials: Math.round(a.materials * (1 - k)) }) }
  const proj = Array.from({ length: 12 }, (_, i) => ({ name: 'M' + (i + 1), Savings: Math.round(after.saved * (i + 1)) }))
  const save = async () => {
    setSaving(true)
    try {
      await saveScenario(t, `Saving ${money(after.saved)} a month, DSCR ${times(afterDscr)}`)
      notify('Scenario saved to backend database.')
    } catch (err) {
      notify(extractApiError(err, 'Could not save scenario.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Page>
      <PageHeader title="Green savings simulator" subtitle="Move the sliders to set what you expect to spend after efficiency upgrades. Results update instantly." />
      <Disclaimer>Savings are your own estimates, not guaranteed outcomes. Check supplier quotes before relying on them.</Disclaimer>
      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <Card>
          <h3 className="mb-4 font-extrabold">Expected monthly spend</h3>
          {ITEMS.map(([k, label, Icon]) => (
            <div key={k} className="mb-5">
              <div className="mb-1.5 flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 font-semibold"><Icon size={16} className="text-emerald-600" />{label}</span>
                <span className="tabular-nums"><s className="text-slate-400">{money(a[k])}</s> <b className="text-emerald-700">{money(t[k])}</b></span>
              </div>
              <input type="range" min="0" max={a[k]} step="10" value={t[k]} aria-label={`${label} expected monthly spend`} onChange={(e) => setT({ ...t, [k]: +e.target.value })} className="h-2 w-full cursor-pointer accent-emerald-500" />
              <p className="mt-1 text-xs text-slate-500">Saving {money(a[k] - t[k])} a month</p>
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <button onClick={applyEstimate} className="btn btn-outline"><Wand2 size={15} />Use my estimate</button>
            <button onClick={() => setT({ fuel: a.fuel, electricity: a.electricity, materials: a.materials })} className="btn btn-outline"><RotateCcw size={15} />Reset</button>
            <button onClick={save} disabled={saving} className="btn btn-primary"><Save size={15} />{saving ? 'Saving...' : 'Save scenario'}</button>
          </div>
          {savedScenarios && savedScenarios.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Saved Scenarios (Persisted)</h4>
              <ul className="space-y-2">
                {savedScenarios.slice(0, 5).map((sc) => (
                  <li key={sc.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{money(sc.monthly_savings_minor / 100)}/mo saved · DSCR {times(sc.dscr_post != null ? Number(sc.dscr_post) : null)}</p>
                      <p className="text-[11px] text-slate-500">{new Date(sc.created_at).toLocaleString()}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setT({
                        fuel: Math.round(sc.fuel_spend_minor / 100),
                        electricity: Math.round(sc.electricity_spend_minor / 100),
                        materials: Math.round(sc.materials_spend_minor / 100),
                      })}
                      className="btn btn-outline px-2.5 py-1 text-xs"
                    >
                      Load
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-4">
            <Card><p className="text-sm text-slate-500">Monthly savings</p><p className="text-2xl font-extrabold text-emerald-600"><CountUp to={after.saved} format={money} duration={0.5} /></p></Card>
            <Card><p className="text-sm text-slate-500">Annual savings</p><p className="text-2xl font-extrabold text-emerald-600"><CountUp to={after.saved * 12} format={money} duration={0.5} /></p></Card>
          </div>
          <Card>
            <table className="w-full"><thead><tr><th className="th" /><th className="th">Before</th><th className="th">After</th></tr></thead><tbody>
              <tr><td className="td font-semibold">Monthly cash flow</td><td className="td tabular-nums">{money(before.cashFlow)}</td><td className="td font-bold tabular-nums text-emerald-700">{money(after.cashFlow)}</td></tr>
              <tr><td className="td font-semibold">Baseline DSCR (existing debt) / Post-Upgrade DSCR</td><td className="td tabular-nums">{times(baselineDscr)}</td><td className="td font-bold tabular-nums text-emerald-700">{times(afterDscr)}</td></tr>
              <tr><td className="td font-semibold">Financing readiness</td><td className="td"><Badge tone={r0.tone}>{r0.label}</Badge></td><td className="td"><motion.span key={r1.label} initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="inline-block"><Badge tone={r1.tone}>{r1.label}</Badge></motion.span></td></tr>
            </tbody></table>
          </Card>
          <Card>
            <h3 className="mb-2 font-extrabold">Cumulative savings over 12 months</h3>
            <div className="h-44"><ResponsiveContainer><AreaChart data={proj}><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#10b981" stopOpacity={0.5} /><stop offset="100%" stopColor="#10b981" stopOpacity={0.02} /></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" /><XAxis dataKey="name" tickLine={false} axisLine={false} /><YAxis tickFormatter={(v) => v / 1000 + 'k'} tickLine={false} axisLine={false} width={40} /><Tooltip content={<ChartTip fmt={(v) => money(v)} />} /><Area type="monotone" dataKey="Savings" stroke="#10b981" strokeWidth={3} fill="url(#sg)" isAnimationActive={false} /></AreaChart></ResponsiveContainer></div>
          </Card>
        </div>
      </div>
    </Page>
  )
}
