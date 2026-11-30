import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { formatCurrency } from '../lib/currency'
import { compare, payment, times } from '../lib/finance'
import { Badge, Card, CountUp, Disclaimer, Field, Page, PageHeader } from '../components/ui'

const band = (d) => (d == null ? ['n/a', 'slate'] : d >= 2 ? ['Strong coverage', 'emerald'] : d >= 1.25 ? ['Adequate coverage', 'emerald'] : d >= 1 ? ['Thin coverage', 'amber'] : ['Cash flow does not cover repayments', 'red'])

export default function Dscr() {
  const { assessment: a } = useApp()
  const baseEval = a ? compare(a) : null
  const [f, setF] = useState(() =>
    a && baseEval
      ? {
          cash: Math.round(baseEval.before.cashFlow),
          existing: a.debtRepayment,
          loan: a.loanAmount,
          term: a.term,
          rate: a.rate,
          savings: a.backendDetail
            ? Math.round(a.backendDetail.total_monthly_savings_minor / 100)
            : Math.round(baseEval.after.saved || a.potentialSavings),
        }
      : { cash: 0, existing: 0, loan: 0, term: 12, rate: 0, savings: 0 }
  )
  useEffect(() => {
    if (!a) return
    const ev = compare(a)
    setF({
      cash: Math.round(ev.before.cashFlow),
      existing: a.debtRepayment,
      loan: a.loanAmount,
      term: a.term,
      rate: a.rate,
      savings: a.backendDetail
        ? Math.round(a.backendDetail.total_monthly_savings_minor / 100)
        : Math.round(ev.after.saved || a.potentialSavings),
    })
  }, [a?.id, a?.backendDetail?.total_monthly_savings_minor])
  if (!a) {
    return (
      <Page>
        <PageHeader title="DSCR calculator" subtitle="Submit an assessment first to explore DSCR sensitivity." />
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">No active assessment selected.</p>
          <Link to="/app/assessment" className="btn btn-primary mt-4 inline-flex">Create assessment</Link>
        </Card>
      </Page>
    )
  }
  const origCcy = a.currency_code || 'NGN'
  const money = (v) => formatCurrency(v, origCcy, 0)
  const n = (k) => +f[k] || 0
  const pmt = payment(n('loan'), n('rate'), n('term')), service = n('existing') + pmt
  const dBefore = n('existing') > 0 ? n('cash') / n('existing') : null, dAfter = service ? (n('cash') + n('savings')) / service : null
  const [label, tone] = band(dAfter)
  const pos = (d) => Math.max(0, Math.min(100, ((d ?? 0) / 3) * 100))
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  return (
    <Page>
      <PageHeader title="DSCR calculator" subtitle="Debt service coverage ratio: how many times your cash flow covers your loan repayments." />
      <Disclaimer>DSCR Formula: monthly cash available for debt service / total monthly debt payments (existing repayments plus the new loan). Cash available is revenue minus operating expenses.</Disclaimer>
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-extrabold">Inputs ({origCcy})</h3>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field id="cash" label={`Monthly cash available (${origCcy})`} type="number" min="0" value={f.cash} onChange={set('cash')} />
            <Field id="existing" label={`Existing monthly repayments (${origCcy})`} type="number" min="0" value={f.existing} onChange={set('existing')} />
            <Field id="loan" label={`New loan amount (${origCcy})`} type="number" min="0" value={f.loan} onChange={set('loan')} />
            <Field id="term" label="Term (months)" type="number" min="1" value={f.term} onChange={set('term')} />
            <Field id="rate" label="Annual interest rate (%)" type="number" min="0" value={f.rate} onChange={set('rate')} />
            <Field id="savings" label={`Monthly green savings (${origCcy})`} type="number" min="0" value={f.savings} onChange={set('savings')} />
          </div>
          <p className="text-xs text-slate-500">Starts from your latest assessment. Change any value to test a different loan.</p>
        </Card>
        <div className="grid gap-5">
          <Card>
            <div className="mb-3 flex items-center justify-between"><h3 className="font-extrabold">Result</h3><Badge tone={tone}>{label}</Badge></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-500">Before green upgrade</p><p className="text-3xl font-extrabold tabular-nums"><CountUp to={dBefore ?? 0} format={(v) => v.toFixed(2) + 'x'} duration={0.5} /></p></div>
              <div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-700">After green upgrade</p><p className="text-3xl font-extrabold tabular-nums text-emerald-700"><CountUp to={dAfter ?? 0} format={(v) => v.toFixed(2) + 'x'} duration={0.5} /></p></div>
            </div>
            <div className="relative mt-6 h-3 overflow-hidden rounded-full" style={{ background: 'linear-gradient(90deg,#ef4444 0%,#ef4444 33%,#f59e0b 33%,#f59e0b 42%,#34d399 42%,#34d399 66%,#059669 66%)' }}>
              <motion.span animate={{ left: pos(dAfter) + '%' }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-white bg-navy-900 shadow" />
            </div>
            <div className="mt-1 flex justify-between text-xs text-slate-500"><span>0x</span><span>1.0x</span><span>2.0x</span><span>3x+</span></div>
          </Card>
          <Card>
            <table className="w-full"><tbody>
              <tr><td className="td border-t-0 text-slate-500">New loan repayment</td><td className="td border-t-0 text-right font-bold tabular-nums">{money(pmt)}</td></tr>
              <tr><td className="td text-slate-500">Total monthly debt payments</td><td className="td text-right font-bold tabular-nums">{money(service)}</td></tr>
              <tr><td className="td text-slate-500">Cash after green savings</td><td className="td text-right font-bold tabular-nums">{money(n('cash') + n('savings'))}</td></tr>
              <tr><td className="td text-slate-500">Cash left after repayments (after savings)</td><td className="td text-right font-bold tabular-nums">{money(n('cash') + n('savings') - service)}</td></tr>
            </tbody></table>
            <p className="mt-3 text-xs text-slate-500">{times(dAfter)} means the business generates that many times the cash needed to pay its monthly debts under these assumptions.</p>
          </Card>
        </div>
      </div>
    </Page>
  )
}
