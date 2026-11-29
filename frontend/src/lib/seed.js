// Demo data. Passwords are plain text because this is a front-end demo with no real authentication.
export const ROLES = { owner: 'Business Owner', analyst: 'Analyst', underwriter: 'Underwriter' }

export const SEED_USERS = [
  { name: 'Ama Owusu', email: 'owner@verdant.demo', pw: 'demo1234', role: 'owner' },
  { name: 'Analyst 01', email: 'analyst@verdant.demo', pw: 'demo1234', role: 'analyst' },
  { name: 'Kwame Mensah', email: 'underwriter@verdant.demo', pw: 'demo1234', role: 'underwriter' },
]

export const SEED_ASSESSMENT = {
  name: 'Accra Fresh Foods', sector: 'Food processing', country_iso3: 'GHA', currency_code: 'GHS', years: 6, employees: 14,
  revenue: 25000, expenses: 19000, existingDebt: 24000, debtRepayment: 2000, reserves: 15000,
  fuel: 2000, electricity: 1500, materials: 3000, potentialSavings: 1200,
  loanAmount: 20000, term: 24, rate: 24, targets: null,
}

const t = (m) => new Date(Date.now() - m * 60000).toISOString()
export const SEED_AUDIT = [
  { id: 's3', ts: t(20), action: 'LOAN_ASSESSMENT_REVIEWED', detail: 'Accra Fresh Foods (demo data)', actor: 'Kwame Mensah', role: 'underwriter' },
  { id: 's2', ts: t(26), action: 'RISK_SCORE_GENERATED', detail: 'Accra Fresh Foods (demo data)', actor: 'System', role: 'system' },
  { id: 's1', ts: t(27), action: 'ASSESSMENT_SUBMITTED', detail: 'Accra Fresh Foods (demo data)', actor: 'Analyst 01', role: 'analyst' },
]
