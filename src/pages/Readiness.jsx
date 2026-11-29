
import { motion } from 'framer-motion'
import { CheckCircle2, Printer, ClipboardCheck } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { compare, money, readiness, recommendations, times } from '../lib/finance'
import { Badge, Card, Disclaimer, Page, PageHeader, fadeUp, levelTone, stagger } from '../components/ui'

export default function Readiness() {
  const { assessment: a, user, logEvent, notify } = useApp()

  const { before, after } = compare(a)
  const r = readiness(after)
  const recs = recommendations(a, before, after)
  const can = ['analyst', 'underwriter'].includes(user.role)

  const rows = [
    ['Financial risk', before.level + ' (' + before.score + '/100)'],
    ['DSCR', times(before.dscr) + (after.saved ? ' → ' + times(after.dscr) + ' with savings' : '')],
    ['Monthly cash flow', money(before.cashFlow) + (after.saved ? ' → ' + money(after.cashFlow) : '')],
    ['Planned monthly savings', money(after.saved || a.potentialSavings) + (after.saved ? '' : ' (estimate, not yet simulated)')],
    ['Loan requested', `${money(a.loanAmount)} over ${a.term} months at ${a.rate}%`],
    ['Estimated loan repayment', money(before.loanPayment) + ' a month'],
  ]

  return (
    <Page>
      <PageHeader
        title="Financing readiness report"
        subtitle="A summary of how ready this business looks for financing."
      >
        <div className="no-print flex gap-2">
          <button onClick={() => window.print()} className="btn btn-ghost">
            <Printer size={16} />
            Print
          </button>

          {can && (
            <button
              onClick={() => {
                logEvent('LOAN_ASSESSMENT_REVIEWED', a.name)
                notify('Review recorded in the audit log.')
              }}
              className="btn btn-primary"
            >
              <ClipboardCheck size={16} />
              Record review
            </button>
          )}
        </div>
      </PageHeader>

      <Disclaimer>
        This report is an assessment, not a bank lending decision. A lender will apply its own criteria.
      </Disclaimer>

      <Card className="mb-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Business
            </p>
            <h2 className="text-2xl font-extrabold">{a.name}</h2>
            <p className="text-sm text-slate-500">
              {a.sector} · {a.years} years · {a.employees} employees
            </p>
          </div>

          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', delay: 0.4 }}
            className="text-right"
          >
            <p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">
              Financing readiness
            </p>
            <Badge tone={r.tone}>{r.label}</Badge>
          </motion.div>
        </div>

        <dl className="grid gap-x-8 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div
              key={k}
              className="flex justify-between gap-4 border-b border-slate-100 py-3 text-sm"
            >
              <dt className="text-slate-500">{k}</dt>
              <dd className="text-right font-bold">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-3 flex flex-wrap gap-2">
          {before.factors.map(([n, s]) => (
            <Badge key={n} tone={levelTone[s]}>
              {n}: {s}
            </Badge>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="mb-3 font-extrabold">Recommendations</h3>

        <motion.ul
          variants={stagger(0.1)}
          initial="hidden"
          animate="show"
          className="space-y-3"
        >
          {recs.map((x) => (
            <motion.li
              key={x}
              variants={fadeUp}
              className="flex gap-3 text-sm"
            >
              <CheckCircle2
                className="mt-0.5 shrink-0 text-emerald-500"
                size={18}
              />
              {x}
            </motion.li>
          ))}
        </motion.ul>
      </Card>
    </Page>
  )
}
