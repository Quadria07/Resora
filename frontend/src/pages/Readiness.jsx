import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Printer, ClipboardCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import { formatCurrency } from '../lib/currency'
import { compare, readiness, recommendations, times } from '../lib/finance'
import { Badge, Card, Disclaimer, Page, PageHeader, fadeUp, levelTone, stagger } from '../components/ui'

export default function Readiness() {
  const { assessment: a, user, recordDecision, notify, formatMoney, displayCurrency, fx } = useApp()
  const [decision, setDecision] = useState('RECOMMENDED')
  const [rationale, setRationale] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  if (!a) {
    return (
      <Page>
        <PageHeader title="Financing readiness report" subtitle="Submit an assessment first to view financing readiness." />
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">No active assessment selected.</p>
          <Link to="/app/assessment" className="btn btn-primary mt-4 inline-flex">Create assessment</Link>
        </Card>
      </Page>
    )
  }

  const origCcy = a.currency_code || 'NGN'
  const cur = (v) => formatCurrency(v, origCcy, 0)
  const fmtPair = (v) => {
    const f = formatMoney(v, origCcy)
    return f.converted ? `${f.primary} (≈ ${f.converted})` : f.primary
  }

  const { before, after } = compare(a)
  const r = readiness(after)
  const recs = recommendations(a, before, after)
  const canReview = ['reviewer', 'admin'].includes(user.role) && Boolean(a.id)
  const detail = a.backendDetail

  const rows = [
    ['Financial readiness', detail ? `${detail.scorecard.tier} (${detail.screening_score}/100)` : `${before.level} (${before.score}/100)`],
    ['DSCR (Baseline -> Post-Upgrade)', detail ? `${times(detail.dscr_baseline != null ? Number(detail.dscr_baseline) : null)} -> ${times(detail.dscr_post_base != null ? Number(detail.dscr_post_base) : null)}` : `${times(before.dscr)} -> ${times(after.dscr)}`],
    ['Monthly cash flow', fmtPair(before.cashFlow)],
    ['Estimated monthly savings', detail ? fmtPair(detail.total_monthly_savings_minor / 100) : fmtPair(after.saved || a.potentialSavings)],
    ['Loan requested', `${fmtPair(a.loanAmount)} over ${a.term} months at ${a.rate}%`],
    ['Estimated loan repayment', detail ? fmtPair(detail.proposed_monthly_debt_service_minor / 100) + ' / month' : fmtPair(before.loanPayment) + ' / month'],
  ]

  const submitReview = async (e) => {
    e.preventDefault()
    setErr('')
    if (rationale.trim().length < 10) {
      setErr('Enter at least 10 characters explaining your review decision.')
      return
    }
    setBusy(true)
    try {
      await recordDecision(a.id, decision, rationale.trim())
      setRationale('')
      notify(`Decision "${decision}" recorded and appended to audit log.`)
    } catch (ex) {
      setErr(extractApiError(ex, 'Failed to record decision.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader
        title="Financing readiness report"
        subtitle="A transparent summary of resource savings, DSCR scenarios, and review status."
      >
        <div className="no-print flex gap-2">
          <button onClick={() => window.print()} className="btn btn-ghost">
            <Printer size={16} />
            Print
          </button>
        </div>
      </PageHeader>

      <Disclaimer>
        This report is an assessment, not a bank lending decision. A lender will apply its own criteria.
        {displayCurrency !== origCcy && fx.available ? ` Indicative ${displayCurrency} equivalents shown alongside authoritative ${origCcy} figures.` : ''}
      </Disclaimer>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Business</p>
            <h2 className="text-2xl font-extrabold">{a.name}</h2>
            <p className="text-sm text-slate-500">
              {a.sector} · {a.country_iso3 || 'NGA'} · Currency: {a.currency_code || 'NGN'}
            </p>
          </div>

          <motion.div initial={{ scale: 0.85, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-right">
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Current Status</p>
            <Badge tone={detail?.status === 'RECOMMENDED' ? 'emerald' : detail?.status === 'DECLINED' ? 'red' : detail?.status === 'NEEDS_INFO' ? 'amber' : r.tone}>
              {detail?.status || r.label}
            </Badge>
          </motion.div>
        </div>

        <dl className="grid gap-x-8 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 border-b border-slate-100 py-3 text-sm">
              <dt className="text-slate-500">{k}</dt>
              <dd className="text-right font-bold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        {detail?.scenarios && (
          <div className="mt-5 overflow-x-auto">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Backend Sensitivity Scenarios (PROJECTED)</p>
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Scenario</th>
                  <th className="th">Assumptions</th>
                  <th className="th text-right">Monthly Savings</th>
                  <th className="th text-right">Post DSCR</th>
                </tr>
              </thead>
              <tbody>
                {detail.scenarios.map((s) => (
                  <tr key={s.scenario_name}>
                    <td className="td font-semibold">{s.scenario_name}</td>
                    <td className="td text-xs text-slate-500">{s.efficiency_realization_pct}% savings, +{s.opex_stress_pct}% OpEx</td>
                    <td className="td text-right font-bold tabular-nums">{cur(s.total_monthly_savings_minor / 100)}</td>
                    <td className="td text-right font-bold tabular-nums">{times(s.dscr_post != null ? Number(s.dscr_post) : null)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {before.factors.map(([n, s]) => (
            <Badge key={n} tone={levelTone[s]}>
              {n}: {s}
            </Badge>
          ))}
        </div>
      </Card>

      {canReview && (
        <Card className="mb-5">
          <h3 className="mb-3 flex items-center gap-2 font-extrabold"><ClipboardCheck size={18} className="text-emerald-700" />Record Reviewer Decision</h3>
          <form onSubmit={submitReview} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="rev-decision" className="mb-1 block text-sm font-semibold text-slate-700">Decision</label>
                <select id="rev-decision" className="input" value={decision} onChange={(e) => setDecision(e.target.value)}>
                  <option value="RECOMMENDED">Recommended for Financing Review</option>
                  <option value="NEEDS_INFO">Needs Additional Information</option>
                  <option value="DECLINED">Declined</option>
                </select>
              </div>
              <div>
                <label htmlFor="rev-rationale" className="mb-1 block text-sm font-semibold text-slate-700">Documented Rationale (min 10 chars)</label>
                <input id="rev-rationale" className="input" value={rationale} onChange={(e) => setRationale(e.target.value)} placeholder="Explain DSCR resilience or missing evidence..." />
              </div>
            </div>
            {err && <p role="alert" className="text-sm font-semibold text-red-600">{err}</p>}
            <div>
              <button disabled={busy} className="btn btn-primary">{busy ? 'Recording...' : 'Submit Decision & Append Audit Log'}</button>
            </div>
          </form>
        </Card>
      )}

      <Card>
        <h3 className="mb-3 font-extrabold">Actionable Recommendations</h3>
        <motion.ul variants={stagger(0.08)} initial="hidden" animate="show" className="space-y-2.5">
          {recs.map((rec) => (
            <motion.li key={rec} variants={fadeUp} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{rec}</span>
            </motion.li>
          ))}
        </motion.ul>
      </Card>
    </Page>
  )
}
