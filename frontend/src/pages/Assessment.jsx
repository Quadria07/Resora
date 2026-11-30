import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Building2, Banknote, Leaf, Landmark, Sparkles } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import { formatCurrency } from '../lib/currency'
import { sectors } from '../lib/finance'
import { SEED_ASSESSMENT } from '../lib/seed'
import { Card, Disclaimer, Field, Page, PageHeader } from '../components/ui'

// [key, label, type, min, max, hint]
const SECTIONS = [
  ['Business information', Building2, [['name', 'Business name', 'text'], ['sector', 'Business sector', 'select'], ['country_iso3', 'Country', 'country'], ['currency_code', 'Currency (ISO)', 'text']]],
  ['Financial information', Banknote, [['revenue', 'Monthly revenue', 'number', 1, 1e8], ['expenses', 'Monthly operating expenses', 'number', 0, 1e8], ['existingDebt', 'Existing debts, total', 'number', 0, 1e9], ['debtRepayment', 'Monthly debt repayment', 'number', 0, 1e8], ['reserves', 'Cash reserves', 'number', 0, 1e9]]],
  ['Sustainability', Leaf, [
    ['fuel', 'Monthly fuel expenditure', 'number', 0, 1e8],
    ['fuelInvestment', 'Fuel upgrade investment cost', 'number', 0, 1e9],
    ['electricity', 'Monthly electricity expenditure', 'number', 0, 1e8],
    ['electricityInvestment', 'Electricity upgrade investment cost', 'number', 0, 1e9],
    ['materials', 'Monthly material waste expenditure', 'number', 0, 1e8],
    ['materialsInvestment', 'Materials upgrade investment cost', 'number', 0, 1e9],
    ['potentialSavings', 'Estimated monthly savings potential', 'number', 0, 1e8],
  ]],
  ['Loan request', Landmark, [['loanAmount', 'Loan amount', 'number', 0, 1e9], ['term', 'Repayment term (months)', 'number', 3, 120], ['rate', 'Annual interest rate (%)', 'number', 0, 80]]],
]

const COUNTRIES = [
  ['NGA', 'Nigeria (NGA)'],
  ['KEN', 'Kenya (KEN)'],
  ['GHA', 'Ghana (GHA)'],
  ['ZAF', 'South Africa (ZAF)'],
  ['EGY', 'Egypt (EGY)'],
  ['IND', 'India (IND)'],
  ['BRA', 'Brazil (BRA)'],
  ['IDN', 'Indonesia (IDN)'],
  ['VNM', 'Viet Nam (VNM)'],
  ['MEX', 'Mexico (MEX)'],
]

const EMPTY_FORM = {
  name: '',
  sector: sectors[0],
  country_iso3: 'NGA',
  currency_code: 'NGN',
  revenue: '',
  expenses: '',
  existingDebt: '0',
  debtRepayment: '0',
  reserves: '0',
  fuel: '0',
  fuelInvestment: '0',
  electricity: '0',
  electricityInvestment: '0',
  materials: '0',
  materialsInvestment: '0',
  potentialSavings: '0',
  loanAmount: '0',
  term: '12',
  rate: '0',
}

export default function Assessment() {
  const { assessment, assessments, selectAssessment, submitAssessment, updateAssessment, notify } = useApp()
  const nav = useNavigate()
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')

  const [d, setD] = useState(() =>
    editId && assessment && assessment.id === editId
      ? { country_iso3: 'NGA', currency_code: 'NGN', ...Object.fromEntries(Object.entries(assessment).filter(([k]) => k !== 'targets' && k !== 'backendDetail')) }
      : { ...EMPTY_FORM }
  )
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (editId && (!assessment || assessment.id !== editId)) {
      const match = assessments.find((x) => x.id === editId)
      if (match) {
        selectAssessment(editId).then((loaded) => {
          setD({
            country_iso3: 'NGA',
            currency_code: 'NGN',
            ...Object.fromEntries(Object.entries(loaded).filter(([k]) => k !== 'targets' && k !== 'backendDetail')),
          })
        })
      }
    }
  }, [editId, assessment, assessments, selectAssessment])

  const profit = (+d.revenue || 0) - (+d.expenses || 0)
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const x = {}
    SECTIONS.flatMap((s) => s[2]).forEach(([k, label, type, mn, mx]) => {
      const v = d[k]
      if (type !== 'number') { if (!String(v ?? '').trim()) x[k] = 'This field is required.'; return }
      if (v === '' || v == null || isNaN(+v)) x[k] = 'Enter a number.'
      else if (+v < mn || +v > mx) x[k] = `Enter a value between ${mn.toLocaleString()} and ${mx.toLocaleString()}.`
    })
    if (!x.expenses && !x.fuel && !x.electricity && !x.materials && +d.fuel + +d.electricity + +d.materials > +d.expenses) x.expenses = 'Fuel, electricity and materials cannot add up to more than total expenses.'
    if (!x.potentialSavings && +d.potentialSavings > +d.fuel + +d.electricity + +d.materials) x.potentialSavings = 'Savings cannot exceed your fuel, electricity and materials spend.'
    if (!x.fuelInvestment && +d.fuel > 0 && +d.fuelInvestment <= 0) x.fuelInvestment = 'Enter the upgrade investment cost (> 0) for fuel.'
    if (!x.electricityInvestment && +d.electricity > 0 && +d.electricityInvestment <= 0) x.electricityInvestment = 'Enter the upgrade investment cost (> 0) for electricity.'
    if (!x.materialsInvestment && +d.materials > 0 && +d.materialsInvestment <= 0) x.materialsInvestment = 'Enter the upgrade investment cost (> 0) for materials.'
    const totalInv = (+d.fuel > 0 ? +d.fuelInvestment : 0) + (+d.electricity > 0 ? +d.electricityInvestment : 0) + (+d.materials > 0 ? +d.materialsInvestment : 0)
    if (!x.loanAmount && (+d.fuel > 0 || +d.electricity > 0 || +d.materials > 0) && +d.loanAmount > totalInv) {
      x.loanAmount = 'Loan amount cannot exceed total resource upgrade investment cost.'
    }
    setErr(x)
    if (Object.keys(x).length) { notify('Fix the highlighted fields.'); return }
    setBusy(true)
    const out = { ...d }
    SECTIONS.flatMap((s) => s[2]).forEach(([k, , t]) => { if (t === 'number') out[k] = +d[k] })
    try {
      if (editId) {
        await updateAssessment(editId, out)
        notify('Assessment updated and recalculated on backend.')
      } else {
        await submitAssessment(out)
        notify('Assessment calculated and saved on backend.')
      }
      nav('/app/risk')
    } catch (apiErr) {
      setErr({ form: extractApiError(apiErr, 'Failed to submit assessment.') })
      notify('Backend validation rejected the submission.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Page>
      <PageHeader title={editId ? 'Edit business assessment' : 'Business assessment'} subtitle="Enter your monthly figures. Everything is validated and calculated by the backend.">
        {!editId && (
          <button type="button" onClick={() => { setD({ country_iso3: 'NGA', currency_code: 'NGN', ...SEED_ASSESSMENT }); setErr({}) }} className="btn btn-ghost"><Sparkles size={16} />Fill with an example</button>
        )}
      </PageHeader>
      <Disclaimer />
      <form noValidate onSubmit={submit} className="grid gap-5">
        {SECTIONS.map(([title, Icon, fields]) => (
          <Card key={title}>
            <h2 className="mb-4 flex items-center gap-2.5 text-lg font-extrabold"><span className="grid h-9 w-9 place-content-center rounded-lg bg-emerald-100 text-emerald-700"><Icon size={18} /></span>{title}</h2>
            <div className="grid gap-x-5 sm:grid-cols-2">
              {fields.map(([k, label, type, mn, mx]) => type === 'select' ? (
                <Field key={k} id={k} label={label} error={err[k]}><select id={k} className="input" value={d[k] || sectors[0]} onChange={set(k)}>{sectors.map((s) => <option key={s}>{s}</option>)}</select></Field>
              ) : type === 'country' ? (
                <Field key={k} id={k} label={label} error={err[k]}><select id={k} className="input" value={d[k] || 'NGA'} onChange={set(k)}>{COUNTRIES.map(([code, cname]) => <option key={code} value={code}>{cname}</option>)}</select></Field>
              ) : (
                <Field key={k} id={k} label={label} error={err[k]} type={type} min={mn} max={mx} step={type === 'number' ? 'any' : undefined} inputMode={type === 'number' ? 'decimal' : undefined} value={d[k] ?? (k === 'currency_code' ? 'NGN' : '')} onChange={set(k)} />
              ))}
              {title === 'Financial information' && (
                <div className="mb-4"><p className="mb-1 text-sm font-semibold text-slate-700">Monthly profit (calculated)</p><motion.p key={profit} initial={{ scale: 0.95, opacity: 0.6 }} animate={{ scale: 1, opacity: 1 }} className={`rounded-xl px-3.5 py-2.5 font-extrabold tabular-nums ${profit >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{formatCurrency(profit, d.currency_code || 'NGN', 0)}</motion.p></div>
              )}
            </div>
          </Card>
        ))}
        <motion.div variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }} className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className="btn btn-primary px-7 py-3 text-base">{busy ? 'Analysing…' : (editId ? 'Save changes' : 'Submit assessment')}</button>
          {err.form && <p role="alert" className="text-sm font-semibold text-red-600">{err.form}</p>}
          <p className="text-sm text-slate-400">Your risk score, DSCR and readiness report update straight away.</p>
        </motion.div>
      </form>
    </Page>
  )
}
