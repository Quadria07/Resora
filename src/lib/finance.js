// All financial maths lives here so the backend engine can replace it later.
// DSCR definition used everywhere:
//   DSCR = monthly cash available for debt service (revenue - operating expenses)
//          / total monthly debt payments (existing repayments + new loan repayment)
export const money = (n, d = 0) => 'GH₵' + Number(n || 0).toLocaleString('en-GH', { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (v, d = 0) => (v * 100).toFixed(d) + '%'
export const times = (v) => (v == null || !isFinite(v) ? 'n/a' : v.toFixed(2) + 'x')

export function payment(amount, annualRate, months) {
  const r = annualRate / 1200
  if (!months) return 0
  return r ? (amount * r) / (1 - Math.pow(1 + r, -months)) : amount / months
}

const clamp = (x) => Math.max(0, Math.min(1, x))

// t = planned monthly spend per category (defaults to current spend)
export function evaluate(a, t = {}) {
  const fuel = t.fuel ?? a.fuel, electricity = t.electricity ?? a.electricity, materials = t.materials ?? a.materials
  const saved = a.fuel - fuel + (a.electricity - electricity) + (a.materials - materials)
  const revenue = +a.revenue, expenses = +a.expenses - saved, cashFlow = revenue - expenses
  const loanPayment = payment(+a.loanAmount, +a.rate, +a.term)
  const debtService = +a.debtRepayment + loanPayment
  const dscr = debtService > 0 ? cashFlow / debtService : null
  const expenseRatio = revenue ? expenses / revenue : 1
  const debtBurden = revenue ? a.debtRepayment / revenue : 0
  const reserveMonths = expenses > 0 ? a.reserves / expenses : 0
  const d = dscr ?? 3
  // Transparent rule-based estimate (placeholder until the ML model is connected).
  const score = Math.round(clamp((expenseRatio - 0.5) / 0.45) * 30 + clamp((2 - d) / 1.5) * 35 + clamp((3 - reserveMonths) / 3) * 20 + clamp(debtBurden / 0.3) * 15)
  const level = score < 30 ? 'Low' : score < 60 ? 'Moderate' : 'High'
  const factors = [
    ['Expense pressure', expenseRatio < 0.65 ? 'Good' : expenseRatio < 0.8 ? 'Moderate' : 'High', pct(expenseRatio) + ' of revenue'],
    ['Cash flow health', d >= 1.5 ? 'Good' : d >= 1.2 ? 'Moderate' : 'High', 'DSCR ' + times(dscr)],
    ['Debt burden', debtBurden < 0.1 ? 'Good' : debtBurden < 0.2 ? 'Moderate' : 'High', pct(debtBurden) + ' of revenue'],
    ['Reserve cover', reserveMonths >= 3 ? 'Good' : reserveMonths >= 1.5 ? 'Moderate' : 'High', reserveMonths.toFixed(1) + ' months of expenses'],
  ]
  return { revenue, expenses, cashFlow, loanPayment, debtService, dscr, expenseRatio, debtBurden, reserveMonths, score, level, factors, saved, fuel, electricity, materials, other: expenses - fuel - electricity - materials }
}

export function readiness(m) {
  if (m.dscr != null && m.dscr >= 1.5 && m.level !== 'High') return { label: 'Ready to apply', tone: 'emerald' }
  if (m.dscr != null && m.dscr >= 1.2) return { label: 'Improving', tone: 'amber' }
  return { label: 'Not ready yet', tone: 'red' }
}

export function compare(a) {
  const before = evaluate(a)
  const after = a.targets ? evaluate(a, a.targets) : before
  return { before, after, monthlySavings: after.saved, annualSavings: after.saved * 12 }
}

export function recommendations(a, before, after) {
  const r = []
  if (a.fuel / a.expenses > 0.1) r.push('Reduce fuel expenditure: it is a large share of your operating costs.')
  if (a.electricity / a.expenses > 0.08) r.push('Review electricity use. Efficient equipment or solar can cut a recurring cost.')
  if (before.expenseRatio > 0.7) r.push('Monitor monthly operating expenses: they are using ' + pct(before.expenseRatio) + ' of revenue.')
  if (before.reserveMonths < 3) r.push('Build cash reserves towards three months of operating expenses.')
  if ((before.dscr ?? 9) < 1.5) r.push('Improve debt repayment capacity: consider a smaller loan or a longer term.')
  if (after.saved > 0) r.push(`Your planned savings of ${money(after.saved)} a month lift coverage from ${times(before.dscr)} to ${times(after.dscr)}.`)
  if (!r.length) r.push('Keep tracking expenses monthly and maintain your reserves.')
  return r
}

export const sectors = ['Food processing', 'Agriculture', 'Retail', 'Manufacturing', 'Transport and logistics', 'Hospitality', 'Services', 'Construction', 'Other']
