import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import AuthShell from '../components/AuthShell'
import { Field, PasswordField } from '../components/ui'

const QUICK_ACCESS = [
  ['Business Owner Access', 'Manage business assessments and view financial readiness.', 'applicant@resora.demo', 'ResoraDemo123!'],
  ['Reviewer Access', 'Access the review workspace and evaluate submitted assessments.', 'reviewer@resora.demo', 'ResoraReview123!'],
]

export default function Login() {
  const { user, login } = useApp()
  const nav = useNavigate()
  const loc = useLocation()
  const [f, setF] = useState({ email: '', pw: '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  if (user) return <Navigate to="/app" replace />

  const go = async (email, pw) => {
    const e = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.'
    if (!pw) e.pw = 'Enter your password.'
    setErr(e)
    if (Object.keys(e).length) return
    setBusy(true)
    try {
      await login(email, pw)
      nav(loc.state?.from || '/app', { replace: true })
    } catch (x) {
      setErr({ form: extractApiError(x, 'Email or password is incorrect.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Sign in to access your Resora assessment or review workspace.">
      <form noValidate onSubmit={(e) => { e.preventDefault(); go(f.email, f.pw) }}>
        <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} error={err.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <PasswordField id="pw" label="Password" autoComplete="current-password" value={f.pw} error={err.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} />
        <p role="alert" className="mb-3 min-h-5 text-sm font-medium text-red-600">{err.form}</p>
        <button disabled={busy} className="btn btn-primary w-full">{busy ? 'Signing in...' : 'Sign in'}</button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs font-medium text-slate-500"><span className="h-px flex-1 bg-slate-200" />Quick Access (Test Accounts)<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {QUICK_ACCESS.map(([label, desc, em, pw]) => (
          <button
            key={em}
            type="button"
            disabled={busy}
            onClick={() => go(em, pw)}
            className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-left transition hover:border-emerald-500 hover:bg-emerald-50/50 disabled:opacity-50"
          >
            <span className="text-xs font-bold text-slate-900">{label}</span>
            <span className="mt-0.5 text-[11px] leading-snug text-slate-500">{desc}</span>
          </button>
        ))}
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">New business? <Link to="/register" className="font-bold text-emerald-700 hover:underline">Get started</Link></p>
    </AuthShell>
  )
}
