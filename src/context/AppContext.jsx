import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { SEED_USERS, SEED_ASSESSMENT, SEED_AUDIT } from '../lib/seed'
import { syncAssessment, isLive } from '../lib/api'

const Ctx = createContext(null)
export const useApp = () => useContext(Ctx)
const KEY = 'verdantcredit-v1'
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

function load() { try { return JSON.parse(localStorage.getItem(KEY)) } catch { return null } }
const entry = (s, action, detail, u) => ({ ...s, audit: [{ id: uid(), ts: new Date().toISOString(), action, detail, actor: u ? u.name : 'System', role: u ? u.role : 'system' }, ...s.audit] })

export function AppProvider({ children }) {
  const [state, setState] = useState(() => load() || { users: SEED_USERS, assessment: SEED_ASSESSMENT, audit: SEED_AUDIT, session: null })
  const [toast, setToast] = useState('')
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch {} }, [state])
  const user = state.users.find((u) => u.email === state.session) || null

  const notify = useCallback((m) => { setToast(m); setTimeout(() => setToast(''), 2800) }, [])

  const login = (email, pw) => {
    const u = state.users.find((x) => x.email === email.trim().toLowerCase() && x.pw === pw)
    if (!u) throw new Error('Email or password is incorrect.')
    setState((s) => entry({ ...s, session: u.email }, 'LOGIN', 'Signed in', u))
    return u
  }
  const register = ({ name, email, pw, role }) => {
    email = email.trim().toLowerCase()
    if (state.users.some((x) => x.email === email)) throw new Error('That email is already registered. Log in instead.')
    const u = { name: name.trim(), email, pw, role }
    setState((s) => entry({ ...s, users: [...s.users, u], session: email }, 'REGISTER', 'Account created as ' + role, u))
    return u
  }
  const logout = () => setState((s) => entry({ ...s, session: null }, 'LOGOUT', 'Signed out', user))

  const submitAssessment = async (data) => {
    setState((s) => entry(entry({ ...s, assessment: { ...data, targets: null } }, 'ASSESSMENT_SUBMITTED', 'Business assessed: ' + data.name, user), 'RISK_SCORE_GENERATED', data.name, null))
    if (isLive) { try { await syncAssessment(data) } catch { notify('Saved locally. The backend could not be reached.') } }
  }
  const saveScenario = (targets, detail) => setState((s) => entry({ ...s, assessment: { ...s.assessment, targets } }, 'SIMULATION_COMPLETED', detail, user))
  const logEvent = (action, detail) => setState((s) => entry(s, action, detail, user))

  return <Ctx.Provider value={{ user, assessment: state.assessment, audit: state.audit, login, register, logout, submitAssessment, saveScenario, logEvent, notify, toast }}>{children}</Ctx.Provider>
}
