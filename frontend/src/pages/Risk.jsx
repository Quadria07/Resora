import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Globe2 } from 'lucide-react'
import { RadialBar, RadialBarChart, ResponsiveContainer, PolarAngleAxis } from 'recharts'
import { useApp } from '../context/AppContext'
import { compare, pct } from '../lib/finance'
import { Badge, Card, CountUp, Disclaimer, Page, PageHeader, fadeUp, levelTone, stagger } from '../components/ui'

const DOT = { Good: 'bg-emerald-500', Moderate: 'bg-amber-500', High: 'bg-red-500' }

export default function Risk() {
  const { user, assessment: a, benchmarks, mlInsights } = useApp()
  const isReviewer = user?.role === 'reviewer' || user?.role === 'admin'
  if (!a) {
    return (
      <Page>
        <PageHeader title="Financial readiness &amp; risk analysis" subtitle="Select or submit an assessment first to view its readiness scorecard." />
        <Card className="p-8 text-center">
          <p className="text-sm text-slate-600">No active assessment selected.</p>
          <Link to={isReviewer ? '/app' : '/app/assessment'} className="btn btn-primary mt-4 inline-flex">
            {isReviewer ? 'Back to review queue' : 'Create assessment'}
          </Link>
        </Card>
      </Page>
    )
  }
  const { before: m } = compare(a)
  const sc = a.backendDetail?.scorecard
  const postDscr = a.backendDetail?.dscr_post_base != null ? Number(a.backendDetail.dscr_post_base) : m.dscr
  const displayScore = sc ? sc.score : m.score
  const displayTier = sc ? sc.tier : `${m.level} risk`
  const color = displayScore >= 75 ? '#10b981' : displayScore >= 50 ? '#f59e0b' : '#ef4444'
  const text = displayScore >= 75
    ? `${a.name} shows strong financial readiness. Operating expenses use ${pct(m.expenseRatio)} of monthly revenue and post-upgrade DSCR is ${postDscr == null ? 'N/A' : postDscr.toFixed(2) + 'x'}.`
    : displayScore >= 50
      ? `${a.name} shows moderate financial readiness. Operating expenses use ${pct(m.expenseRatio)} of monthly revenue and post-upgrade DSCR is ${postDscr == null ? 'N/A' : postDscr.toFixed(2) + 'x'}.`
      : `${a.name} is under elevated financial pressure. Expenses use ${pct(m.expenseRatio)} of revenue and post-upgrade DSCR is ${postDscr == null ? 'N/A' : postDscr.toFixed(2) + 'x'}.`

  return (
    <Page>
      <PageHeader title="Financial readiness &amp; risk analysis" subtitle="Transparent rule-based readiness score alongside country-level World Bank context." />
      <Disclaimer>
        {sc?.disclaimer || 'This is a transparent rule-based readiness estimate, not an ML default-probability prediction or lender underwriting decision.'}
      </Disclaimer>

      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Card className="text-center">
          <h3 className="font-extrabold">Readiness scorecard</h3>
          <div className="relative mx-auto h-60 max-w-[260px]">
            <ResponsiveContainer><RadialBarChart innerRadius="72%" outerRadius="100%" data={[{ v: displayScore }]} startAngle={210} endAngle={-30}><PolarAngleAxis type="number" domain={[0, 100]} tick={false} /><RadialBar dataKey="v" cornerRadius={20} background={{ fill: '#e2e8f0' }} fill={color} animationDuration={1200} /></RadialBarChart></ResponsiveContainer>
            <div className="absolute inset-0 grid place-content-center"><p className="text-5xl font-extrabold tabular-nums"><CountUp to={displayScore} /><span className="text-xl text-slate-400">/100</span></p></div>
          </div>
          <Badge tone={displayScore >= 75 ? 'emerald' : displayScore >= 50 ? 'amber' : 'red'}>{displayTier}</Badge>
          <p className="mt-4 text-left text-sm text-slate-600">{text}</p>
        </Card>

        <Card>
          <h3 className="mb-3 font-extrabold">What drives the score (PROJECTED / Deterministic)</h3>
          <motion.ul variants={stagger(0.08)} initial="hidden" animate="show" className="divide-y divide-slate-100">
            {sc?.drivers ? sc.drivers.map((drv) => (
              <motion.li key={drv} variants={fadeUp} className="flex items-center gap-3 py-3 text-sm text-slate-700">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{drv}</span>
              </motion.li>
            )) : m.factors.map(([name, status, detail]) => (
              <motion.li key={name} variants={fadeUp} className="flex items-center gap-4 py-3.5">
                <span className={`h-3 w-3 shrink-0 rounded-full ${DOT[status]}`} />
                <div className="min-w-0 flex-1"><p className="font-bold">{name}</p><p className="text-sm text-slate-500">{detail}</p></div>
                <Badge tone={levelTone[status]}>{status}</Badge>
              </motion.li>
            ))}
          </motion.ul>
          {isReviewer ? (
            <Link to="/app/dscr" className="btn btn-primary mt-4">Inspect DSCR analysis</Link>
          ) : (
            <Link to="/app/simulator" className="btn btn-primary mt-4">See how savings change this</Link>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 font-extrabold"><Globe2 size={18} className="text-emerald-700" />World Bank Country Context ({a.country_iso3 || 'NGA'})</h3>
            <Badge tone="blue">BENCHMARK_CONTEXT</Badge>
          </div>
          {benchmarks?.available ? (
            <div className="space-y-2.5">
              {benchmarks.indicators.map((ind) => (
                <div key={ind.indicator_id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-800">{ind.indicator_name}</p>
                    <p className="text-xs text-slate-500">{ind.indicator_id} ({ind.year})</p>
                  </div>
                  <span className="font-mono text-base font-extrabold tabular-nums text-navy-900">{Number(ind.value).toFixed(1)}%</span>
                </div>
              ))}
              <p className="text-xs text-slate-500">{benchmarks.source_attribution}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">{benchmarks?.message || 'Country benchmark data unavailable.'}</p>
          )}
        </Card>

        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-extrabold">Country-Level Financial Inclusion ML Insights</h3>
            <Badge tone="blue">MACRO ML</Badge>
          </div>
          {mlInsights?.available ? (
            <div className="space-y-3 text-sm">
              <p className="text-xs text-slate-600">
                <strong>Scope:</strong> {mlInsights.model_scope} ({mlInsights.selected_model}, {mlInsights.usable_records} rows across {mlInsights.unique_countries} countries; Unseen-country R2: {mlInsights.grouped_holdout_metrics?.holdout_r2}, MAE: {mlInsights.grouped_holdout_metrics?.holdout_mae} pp).
              </p>
              {mlInsights.country_context && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Actual Account Ownership ({mlInsights.country_context.latest_year})</p>
                    <p className="text-xl font-extrabold tabular-nums">{mlInsights.country_context.actual_account_ownership_pct}%</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <p className="text-xs text-slate-500">Macro Model Estimate (OOF)</p>
                    <p className="text-xl font-extrabold tabular-nums">{mlInsights.country_context.oof_predicted_account_ownership_pct}%</p>
                  </div>
                </div>
              )}
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                {mlInsights.country_context
                  ? `The out-of-fold estimate (${mlInsights.country_context.oof_predicted_account_ownership_pct}%) reflects what GDP, internet, mobile, electricity, and bank branch metrics predict for a peer country. ${
                      mlInsights.country_context.actual_account_ownership_pct >= mlInsights.country_context.oof_predicted_account_ownership_pct
                        ? `An actual rate of ${mlInsights.country_context.actual_account_ownership_pct}% exceeds that baseline, indicating stronger digital/mobile-money adoption.`
                        : `An actual rate of ${mlInsights.country_context.actual_account_ownership_pct}% trails that baseline, indicating structural access gaps.`
                    }`
                  : 'Country-level context only; does not score individual MSMEs.'}
              </p>
              <div className="space-y-1.5">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Top Country-Level Associations (Non-Causal)</p>
                {mlInsights.permutation_importance_on_holdout?.slice(0, 4).map((f) => (
                  <div key={f.feature_id} className="flex justify-between text-xs">
                    <span className="text-slate-700">{f.feature_name}</span>
                    <span className="font-mono font-bold tabular-nums">{f.importance_mean.toFixed(3)}</span>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">{mlInsights.limitations?.[0]}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Contextual ML insights unavailable.</p>
          )}
        </Card>
      </div>
    </Page>
  )
}
