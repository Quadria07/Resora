import axios from 'axios'

const base = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:8000' : '')
const TOKEN_KEY = 'resora_access_token'

export const http = axios.create({
  baseURL: base,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401 && !err?.config?.url?.includes('/auth/login')) {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem('resora_user')
    }
    return Promise.reject(err)
  }
)

export function saveToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function extractApiError(err, fallback = 'Request failed') {
  const detail = err?.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (d?.loc ? `${d.loc[d.loc.length - 1]}: ${d.msg}` : d?.msg))
      .filter(Boolean)
      .join('; ')
  }
  return err?.message || fallback
}

export const apiClient = {
  login: async (email, password) => {
    const { data } = await http.post('/api/v1/auth/login', { email, password })
    return data
  },
  register: async (email, password, full_name) => {
    const { data } = await http.post('/api/v1/auth/register', {
      email,
      password,
      full_name,
    })
    return data
  },
  me: async () => {
    const { data } = await http.get('/api/v1/auth/me')
    return data
  },
  listAssessments: async (status) => {
    const { data } = await http.get('/api/v1/assessments', {
      params: status ? { status } : undefined,
    })
    return data
  },
  getAssessment: async (id) => {
    const { data } = await http.get(`/api/v1/assessments/${encodeURIComponent(id)}`)
    return data
  },
  createAssessment: async (payload) => {
    const { data } = await http.post('/api/v1/assessments', payload)
    return data
  },
  updateAssessment: async (id, payload) => {
    const { data } = await http.put(
      `/api/v1/assessments/${encodeURIComponent(id)}`,
      payload
    )
    return data
  },
  recordDecision: async (id, decision, rationale) => {
    const { data } = await http.post(
      `/api/v1/assessments/${encodeURIComponent(id)}/decisions`,
      { decision, rationale }
    )
    return data
  },
  getAuditLog: async (id) => {
    const { data } = await http.get(
      `/api/v1/assessments/${encodeURIComponent(id)}/audit`
    )
    return data
  },
  listSavedScenarios: async (id) => {
    const { data } = await http.get(
      `/api/v1/assessments/${encodeURIComponent(id)}/scenarios`
    )
    return data
  },
  saveScenario: async (id, payload) => {
    const { data } = await http.post(
      `/api/v1/assessments/${encodeURIComponent(id)}/scenarios`,
      payload
    )
    return data
  },
  getCountryBenchmarks: async (iso3) => {
    const { data } = await http.get(
      `/api/v1/benchmarks/countries/${encodeURIComponent(iso3)}`
    )
    return data
  },
  getInclusionInsights: async (iso3) => {
    const { data } = await http.get('/api/v1/ml/inclusion-insights', {
      params: iso3 ? { country_iso3: iso3 } : undefined,
    })
    return data
  },
  getFxRates: async (countryHint, tz) => {
    const params = {}
    if (countryHint) params.country_hint = countryHint
    if (tz) params.tz = tz
    const { data } = await http.get('/api/v1/fx/rates', { params })
    return data
  },
}

/**
 * Map UI form inputs (major currency units) into the strict FastAPI AssessmentCreateRequest.
 */
export function toBackendAssessmentPayload(form) {
  const toMinor = (v) => Math.max(0, Math.round(Number(v || 0) * 100))
  const fuelSpend = toMinor(form.fuel)
  const elecSpend = toMinor(form.electricity)
  const matSpend = toMinor(form.materials)
  const totalResourceSpend = fuelSpend + elecSpend + matSpend
  const loanMinor = toMinor(form.loanAmount)

  const desiredSavingsMinor = toMinor(form.potentialSavings)
  const rawGainPct =
    totalResourceSpend > 0 && desiredSavingsMinor > 0
      ? (desiredSavingsMinor / totalResourceSpend) * 100
      : 30
  const gainPct = Math.min(80, Math.max(5, Number(rawGainPct.toFixed(4))))

  const fuelInv = toMinor(form.fuelInvestment)
  const elecInv = toMinor(form.electricityInvestment)
  const matInv = toMinor(form.materialsInvestment)

  const resourceItems = []
  if (fuelSpend > 0) {
    resourceItems.push({
      resource_type: 'diesel',
      unit_label: 'liters/month',
      current_monthly_units: String(Math.max(1, Math.round(Number(form.fuel) || 1))),
      current_monthly_spend_minor: fuelSpend,
      proposed_efficiency_gain_pct: String(gainPct),
      investment_cost_minor: fuelInv > 0 ? fuelInv : Math.max(100, fuelSpend),
    })
  }
  if (elecSpend > 0) {
    resourceItems.push({
      resource_type: 'electricity',
      unit_label: 'kWh/month',
      current_monthly_units: String(Math.max(1, Math.round(Number(form.electricity) || 1))),
      current_monthly_spend_minor: elecSpend,
      proposed_efficiency_gain_pct: String(gainPct),
      investment_cost_minor: elecInv > 0 ? elecInv : Math.max(100, elecSpend),
    })
  }
  if (matSpend > 0) {
    resourceItems.push({
      resource_type: 'materials',
      unit_label: 'kg/month',
      current_monthly_units: String(Math.max(1, Math.round(Number(form.materials) || 1))),
      current_monthly_spend_minor: matSpend,
      proposed_efficiency_gain_pct: String(gainPct),
      investment_cost_minor: matInv > 0 ? matInv : Math.max(100, matSpend),
    })
  }
  if (resourceItems.length === 0) {
    const fallbackInv = fuelInv + elecInv + matInv
    resourceItems.push({
      resource_type: 'electricity',
      unit_label: 'kWh/month',
      current_monthly_units: '100',
      current_monthly_spend_minor: Math.max(100, toMinor(form.expenses) || 10000),
      proposed_efficiency_gain_pct: String(gainPct),
      investment_cost_minor: fallbackInv > 0 ? fallbackInv : Math.max(loanMinor, 10000),
    })
  }

  return {
    business_name: String(form.name || '').trim(),
    sector: String(form.sector || 'Other').trim(),
    country_iso3: String(form.country_iso3 || 'NGA').toUpperCase(),
    currency_code: String(form.currency_code || 'NGN').toUpperCase(),
    monthly_revenue_minor: toMinor(form.revenue),
    monthly_opex_minor: toMinor(form.expenses),
    existing_monthly_debt_service_minor: toMinor(form.debtRepayment),
    existing_total_debt_minor: toMinor(form.existingDebt),
    cash_reserves_minor: toMinor(form.reserves),
    proposed_financing_amount_minor: loanMinor,
    annual_interest_rate_pct: String(Number(form.rate || 0)),
    tenor_months: Math.min(120, Math.max(3, Math.round(Number(form.term || 12)))),
    resource_items: resourceItems,
  }
}

/**
 * Convert backend AssessmentDetail (minor units) to the teammate's UI assessment shape (major units).
 */
export function fromBackendAssessment(detail) {
  const byType = (t) =>
    detail.resource_items
      .filter((ri) => ri.resource_type === t)
      .reduce((acc, ri) => acc + ri.current_monthly_spend_minor / 100, 0)

  const invByType = (t) =>
    detail.resource_items
      .filter((ri) => ri.resource_type === t)
      .reduce((acc, ri) => acc + ri.investment_cost_minor / 100, 0)

  const fuel = byType('diesel')
  const electricity = byType('electricity')
  const materials = byType('materials') + byType('water')
  const fuelInvestment = invByType('diesel')
  const electricityInvestment = invByType('electricity')
  const materialsInvestment = invByType('materials') + invByType('water')

  return {
    id: detail.id,
    name: detail.business_name,
    sector: detail.sector,
    country_iso3: detail.country_iso3,
    currency_code: detail.currency_code,
    status: detail.status,
    years: 5,
    employees: 12,
    revenue: detail.monthly_revenue_minor / 100,
    expenses: detail.monthly_opex_minor / 100,
    existingDebt: detail.existing_total_debt_minor / 100,
    debtRepayment: detail.existing_monthly_debt_service_minor / 100,
    reserves: (detail.cash_reserves_minor ?? 0) / 100,
    fuel,
    electricity,
    materials,
    fuelInvestment,
    electricityInvestment,
    materialsInvestment,
    potentialSavings: detail.total_monthly_savings_minor / 100,
    loanAmount: detail.proposed_financing_amount_minor / 100,
    term: detail.tenor_months,
    rate: Number(detail.annual_interest_rate_pct),
    targets: null,
    backendDetail: detail,
  }
}
