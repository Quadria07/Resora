import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { SEED_ASSESSMENT } from '../lib/seed'
import {
  apiClient,
  extractApiError,
  fromBackendAssessment,
  getToken,
  saveToken,
  toBackendAssessmentPayload,
} from '../lib/api'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)

const USER_KEY = 'resora_user'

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
  const [assessment, setAssessment] = useState(SEED_ASSESSMENT)
  const [audit, setAudit] = useState([])
  const [benchmarks, setBenchmarks] = useState(null)
  const [mlInsights, setMlInsights] = useState(null)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState('')

  const notify = useCallback((m) => {
    setToast(m)
    setTimeout(() => setToast(''), 3200)
  }, [])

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
    if (assessmentId && (role === 'reviewer' || role === 'admin')) {
      try {
        const events = await apiClient.getAuditLog(assessmentId)
        setAudit(events)
      } catch {
        setAudit([])
      }
    }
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
        }
      } catch (err) {
        notify(extractApiError(err, 'Could not load assessments from backend.'))
      } finally {
        setLoading(false)
      }
    },
    [user, loadContextualData, notify]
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

  const logout = () => {
    saveToken(null)
    localStorage.removeItem(USER_KEY)
    setUser(null)
    setAssessments([])
    setAudit([])
    setAssessment(SEED_ASSESSMENT)
  }

  const submitAssessment = async (form) => {
    const payload = toBackendAssessmentPayload(form)
    const detail = await apiClient.createAssessment(payload)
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

  const saveScenario = (targets, detail) => {
    setAssessment((prev) => ({ ...prev, targets }))
    if (detail) notify(detail)
  }

  const logEvent = () => {}

  return (
    <Ctx.Provider
      value={{
        user,
        assessments,
        assessment,
        audit,
        benchmarks,
        mlInsights,
        loading,
        login,
        register,
        logout,
        refreshAssessments,
        selectAssessment,
        submitAssessment,
        recordDecision,
        saveScenario,
        logEvent,
        notify,
        toast,
      }}
    >
      {children}
    </Ctx.Provider>
  )
}
