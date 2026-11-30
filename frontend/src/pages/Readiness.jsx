import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, Printer, ClipboardCheck, Download } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import { formatCurrency } from '../lib/currency'
import { compare, readiness, times } from '../lib/finance'
import { Badge, Card, Disclaimer, Page, PageHeader, fadeUp, stagger } from '../components/ui'

export default function Readiness() {
  const { assessment: a, user, recordDecision, notify, formatMoney, displayCurrency, fx } = useApp()
  const [decision, setDecision] = useState('RECOMMENDED')
  const [rationale, setRationale] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [actionMsg, setActionMsg] = useState('')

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
  const canReview = ['reviewer', 'admin'].includes(user.role) && Boolean(a.id)
  const detail = a.backendDetail

  const rows = [
    ['Financial readiness', detail ? `${detail.scorecard.tier} (${detail.screening_score}/100)` : `${before.level} (${before.score}/100)`],
    ['DSCR (Baseline -> Post-Upgrade)', detail ? `${times(detail.dscr_baseline != null ? Number(detail.dscr_baseline) : null)} -> ${times(detail.dscr_post_base != null ? Number(detail.dscr_post_base) : null)}` : `${times(before.dscr)} -> ${times(after.dscr)}`],
    ['Monthly cash flow', fmtPair(before.cashFlow)],
    ['Cash reserves', fmtPair(detail ? (detail.cash_reserves_minor ?? 0) / 100 : (a.reserves ?? 0))],
    ['Estimated monthly savings', detail ? fmtPair(detail.total_monthly_savings_minor / 100) : fmtPair(after.saved || a.potentialSavings)],
    ['Total upgrade investment', fmtPair(detail ? detail.total_investment_cost_minor / 100 : 0)],
    ['Simple payback period', detail?.simple_payback_months != null ? `${Number(detail.simple_payback_months).toFixed(1)} months` : 'n/a'],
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

  const downloadReport = () => {
    const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Resora Readiness Report - ${esc(a.name)}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:32px auto;padding:0 16px;color:#0f172a}h1{margin:0 0 4px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border-bottom:1px solid #e2e8f0;padding:8px 6px;text-align:left;font-size:14px}th{color:#475569;font-size:12px;text-transform:uppercase}.note{background:#f8fafc;border:1px solid #e2e8f0;padding:10px 12px;border-radius:8px;font-size:12px;color:#475569;margin:12px 0}</style></head><body><h1>${esc(a.name)}</h1><p>${esc(a.sector)} · ${esc(a.country_iso3 || 'NGA')} · Currency: ${esc(origCcy)} · Status: <strong>${esc(detail?.status || r.label)}</strong></p><div class="note">This report is an assessment, not a bank lending decision. A lender will apply its own criteria.</div><table><tbody>${rows.map(([k, v]) => `<tr><td>${esc(k)}</td><td><strong>${esc(v)}</strong></td></tr>`).join('')}</tbody></table>${detail?.scenarios ? `<h3>Sensitivity Scenarios</h3><table><thead><tr><th>Scenario</th><th>Assumptions</th><th>Monthly Savings</th><th>Post DSCR</th></tr></thead><tbody>${detail.scenarios.map((s) => `<tr><td>${esc(s.scenario_name)}</td><td>${esc(s.efficiency_realization_pct)}% savings, +${esc(s.opex_stress_pct)}% OpEx</td><td>${esc(cur(s.total_monthly_savings_minor / 100))}</td><td>${esc(times(s.dscr_post != null ? Number(s.dscr_post) : null))}</td></tr>`).join('')}</tbody></table>` : ''}<h3>Scorecard Drivers</h3><ul>${(detail?.scorecard?.drivers || []).map((d) => `<li>${esc(d)}</li>`).join('')}</ul></body></html>`
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `resora-readiness-${String(a.name || 'report').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    setActionMsg('Report downloaded. If your in-app browser blocked the file, open this link in Chrome or Safari.')
    notify('Readiness report downloaded.')
  }

  return (
    <Page>
      <PageHeader
        title="Financing readiness report"
        subtitle="A transparent summary of resource savings, DSCR scenarios, and review status."
      >
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setActionMsg('Opening print dialog. If your in-app browser blocks printing, tap Download or open in Chrome/Safari.')
              notify('Opening print dialog...')
              setTimeout(() => window.print(), 80)
            }}
            className="btn btn-ghost"
          >
            <Printer size={16} />
            Print
          </button>
          <button type="button" onClick={downloadReport} className="btn btn-outline bg-white/95 text-slate-900 hover:bg-white">
            <Download size={16} />
            Download
          </button>
        </div>
      </PageHeader>
      {actionMsg && (
        <p role="status" className="no-print mb-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-medium text-emerald-200">
          {actionMsg}
        </p>
      )}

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

        {detail?.scorecard?.method && (
          <p className="mt-4 text-xs font-medium text-slate-500">
            Methodology: {detail.scorecard.method}
          </p>
        )}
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
        <h3 className="mb-3 font-extrabold">Scorecard Drivers &amp; Assessment Notes</h3>
        <motion.ul variants={stagger(0.08)} initial="hidden" animate="show" className="space-y-2.5">
          {(detail?.scorecard?.drivers || []).map((drv) => (
            <motion.li key={drv} variants={fadeUp} className="flex items-start gap-2.5 text-sm text-slate-700">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
              <span>{drv}</span>
            </motion.li>
          ))}
        </motion.ul>
        {detail?.scorecard?.disclaimer && (
          <p className="mt-4 text-xs text-slate-500">{detail.scorecard.disclaimer}</p>
        )}
      </Card>
    </Page>
  )
}
