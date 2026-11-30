import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  apiClient,
  extractApiError,
  fromBackendAssessment,
  getToken,
  saveToken,
  toBackendAssessmentPayload,
} from '../lib/api'
import {
  convertCurrency,
  detectBrowserTimezone,
  formatCurrency,
} from '../lib/currency'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const USER_KEY = 'resora_user'
const PREF_CCY_KEY = 'resora_display_currency'

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || !parsed.email || !parsed.role) return null
    return {
      ...parsed,
      name: parsed.name || parsed.full_name || parsed.email,
    }
  } catch {
    return null
  }
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => (getToken() ? loadStoredUser() : null))
  const [assessments, setAssessments] = useState([])
  const [assessment, setAssessment] = useState(null)
  const [savedScenarios, setSavedScenarios] = useState([])
  const [audit, setAudit] = useState([])
  const [benchmarks, setBenchmarks] = useState(null)
  const [mlInsights, setMlInsights] = useState(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const [fx, setFx] = useState({
    available: false,
    rates: {},
    detected_country: 'US',
    detected_currency: 'USD',
    source: '',
    updated_at: null,
    message: null,
  })
  const [currencyOverride, setCurrencyOverride] = useState(
    () => localStorage.getItem(PREF_CCY_KEY) || 'AUTO'
  )

  const displayCurrency =
    currencyOverride === 'AUTO'
      ? fx.detected_currency || 'USD'
      : currencyOverride

  const setDisplayCurrency = useCallback((code) => {
    const next = code || 'AUTO'
    setCurrencyOverride(next)
    if (next === 'AUTO') localStorage.removeItem(PREF_CCY_KEY)
    else localStorage.setItem(PREF_CCY_KEY, next)
  }, [])

  const notify = useCallback((m) => {
    setToast(m)
    setTimeout(() => setToast(''), 3200)
  }, [])

  const refreshFx = useCallback(async (hintOverride) => {
    try {
      const tz = detectBrowserTimezone()
      const data = await apiClient.getFxRates(hintOverride || undefined, tz)
      setFx(data)
      return data
    } catch {
      setFx((prev) => ({
        ...prev,
        available: false,
        rates: {},
        message:
          'Live exchange rates are temporarily unavailable. Showing original assessment currency.',
      }))
      return null
    }
  }, [])

  useEffect(() => {
    refreshFx()
  }, [refreshFx])

  const loadContextualData = useCallback(async (countryIso3, assessmentId, role) => {
    try {
      const [bench, ml] = await Promise.all([
        apiClient.getCountryBenchmarks(countryIso3),
        apiClient.getInclusionInsights(countryIso3),
      ])
      setBenchmarks(bench)
      setMlInsights(ml)
    } catch {
      // contextual data is optional
    }
    if (assessmentId) {
      try {
        const scenarios = await apiClient.listSavedScenarios(assessmentId)
        setSavedScenarios(scenarios)
      } catch {
        setSavedScenarios([])
      }
    }
    if (assessmentId && (role === 'reviewer' || role === 'admin')) {
      try {
        const events = await apiClient.getAuditLog(assessmentId)
        setAudit(events)
      } catch {
        setAudit([])
      }
    }
  }, [])

  const logout = useCallback(() => {
    saveToken(null)
    localStorage.removeItem(USER_KEY)
    setUser(null)
    setAssessments([])
    setSavedScenarios([])
    setAudit([])
    setAssessment(null)
  }, [])

  const refreshAssessments = useCallback(
    async (activeUser) => {
      const u = activeUser || user
      if (!u) return
      setLoading(true)
      try {
        const list = await apiClient.listAssessments()
        setAssessments(list)
        if (list.length > 0) {
          const detail = await apiClient.getAssessment(list[0].id)
          const mapped = fromBackendAssessment(detail)
          setAssessment(mapped)
          await loadContextualData(detail.country_iso3, detail.id, u.role)
        } else {
          setAssessment(null)
        }
      } catch (err) {
        if (err?.response?.status === 401) {
          logout()
          notify('Session expired. Please log in again.')
        } else {
          notify(extractApiError(err, 'Could not load assessments from backend.'))
        }
      } finally {
        setLoading(false)
      }
    },
    [user, loadContextualData, notify, logout]
  )

  useEffect(() => {
    if (user && getToken()) {
      refreshAssessments(user)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const selectAssessment = async (id) => {
    const detail = await apiClient.getAssessment(id)
    const mapped = fromBackendAssessment(detail)
    setAssessment(mapped)
    await loadContextualData(detail.country_iso3, detail.id, user?.role)
    return mapped
  }

  const login = async (email, pw) => {
    const resp = await apiClient.login(email.trim(), pw)
    saveToken(resp.access_token)
    const u = { ...resp.user, name: resp.user.full_name }
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
    await refreshAssessments(u)
    return u
  }

  const register = async ({ name, email, pw }) => {
    const resp = await apiClient.register(email.trim(), pw, name.trim())
    saveToken(resp.access_token)
    const u = { ...resp.user, name: resp.user.full_name }
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
    await refreshAssessments(u)
    return u
  }

  const submitAssessment = async (form) => {
    const payload = toBackendAssessmentPayload(form)
    const detail = await apiClient.createAssessment(payload)
    const mapped = fromBackendAssessment(detail)
    setAssessment(mapped)
    await refreshAssessments(user)
    return mapped
  }

  const updateAssessment = async (id, form) => {
    const payload = toBackendAssessmentPayload(form)
    const detail = await apiClient.updateAssessment(id, payload)
    const mapped = fromBackendAssessment(detail)
    setAssessment(mapped)
    await refreshAssessments(user)
    return mapped
  }

  const recordDecision = async (assessmentId, decision, rationale) => {
    const res = await apiClient.recordDecision(assessmentId, decision, rationale)
    await selectAssessment(assessmentId)
    await refreshAssessments(user)
    return res
  }

  const saveScenario = async (targets, detail) => {
    if (!assessment?.id) return null
    const toMinor = (v) => Math.max(0, Math.round(Number(v || 0) * 100))
    const saved = await apiClient.saveScenario(assessment.id, {
      fuel_spend_minor: toMinor(targets.fuel),
      electricity_spend_minor: toMinor(targets.electricity),
      materials_spend_minor: toMinor(targets.materials),
      note: detail || '',
    })
    setSavedScenarios((prev) => [saved, ...prev])
    setAssessment((prev) => (prev ? { ...prev, targets } : prev))
    return saved
  }

  const formatMoney = useCallback(
    (amountMajor, sourceCurrency, decimals = 0) => {
      const origCode = (sourceCurrency || assessment?.currency_code || 'NGN').toUpperCase()
      const primary = formatCurrency(amountMajor, origCode, decimals)
      if (displayCurrency === origCode) {
        return { primary, converted: null, rate: null }
      }
      if (!fx.available) {
        return { primary, converted: null, rate: null }
      }
      const conv = convertCurrency(amountMajor, origCode, displayCurrency, fx.rates)
      if (!conv) return { primary, converted: null, rate: null }
      return {
        primary,
        converted: formatCurrency(conv.amount, displayCurrency, decimals),
        rate: conv.rate,
        from: origCode,
        to: displayCurrency,
      }
    },
    [assessment?.currency_code, displayCurrency, fx.available, fx.rates]
  )

  return (
    <Ctx.Provider
      value={{
        user,
        assessments,
        assessment,
        savedScenarios,
        audit,
        benchmarks,
        mlInsights,
        loading,
        fx,
        currencyOverride,
        displayCurrency,
        setDisplayCurrency,
        refreshFx,
        formatMoney,
        login,
        register,
        logout,
        refreshAssessments,
        selectAssessment,
        submitAssessment,
        updateAssessment,
        recordDecision,
        saveScenario,
        notify,
        toast,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
