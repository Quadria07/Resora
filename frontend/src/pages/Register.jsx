import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { extractApiError } from '../lib/api'
import AuthShell from '../components/AuthShell'
import { Field, PasswordField } from '../components/ui'

export default function Register() {
  const { user, register } = useApp()
  const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', pw: '', confirm: '' })
  const [err, setErr] = useState({})
  const [busy, setBusy] = useState(false)
  const [showWelcome, setShowWelcome] = useState(false)
  if (user && !showWelcome) return <Navigate to="/app" replace />
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    const x = {}
    if (f.name.trim().length < 2) x.name = 'Enter your full name.'
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) x.email = 'Enter a valid email address.'
    if (f.pw.length < 8 || !/\d/.test(f.pw) || !/[A-Za-z]/.test(f.pw)) x.pw = 'Use at least 8 characters with letters and a number.'
    if (f.confirm !== f.pw) x.confirm = 'Passwords do not match.'
    setErr(x)
    if (Object.keys(x).length) return
    setBusy(true)
    setShowWelcome(true)
    try {
      await register(f)
    } catch (z) {
      setShowWelcome(false)
      setErr({ form: extractApiError(z, 'Could not create account.') })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <AuthShell title="Create your MSME account" subtitle="Start assessing your business in under two minutes.">
        <form noValidate onSubmit={submit}>
          <Field id="name" label="Full name" autoComplete="name" value={f.name} error={err.name} onChange={set('name')} />
          <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} error={err.email} onChange={set('email')} />
          <PasswordField id="pw" label="Password" autoComplete="new-password" value={f.pw} error={err.pw} onChange={set('pw')} />
          <PasswordField id="confirm" label="Confirm password" autoComplete="new-password" value={f.confirm} error={err.confirm} onChange={set('confirm')} />
          <p className="mb-3 text-xs text-slate-500">New accounts register as MSME Applicants. Reviewer accounts are provisioned by administrators.</p>
          <p role="alert" className="mb-3 min-h-5 text-sm font-medium text-red-600">{err.form}</p>
          <button disabled={busy} className="btn btn-primary w-full">{busy ? 'Creating account...' : 'Create account'}</button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-600">Already registered? <Link to="/login" className="font-bold text-emerald-700 hover:underline">Log in</Link></p>
      </AuthShell>

      {showWelcome && user && (
        <div role="dialog" aria-modal="true" aria-labelledby="welcome-title" className="fixed inset-0 z-50 grid place-items-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 size={26} />
            </div>
            <h2 id="welcome-title" className="text-xl font-extrabold text-slate-900">Account created</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Welcome, <span className="font-semibold text-slate-900">{user.name || f.name}</span>. Your MSME Applicant workspace is ready.
            </p>
            <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
              <p><strong className="text-slate-900">1. Business intake:</strong> Enter monthly revenue, operating costs, and resource spend.</p>
              <p><strong className="text-slate-900">2. Savings &amp; DSCR:</strong> Quantify efficiency savings and post-upgrade debt coverage.</p>
              <p><strong className="text-slate-900">3. Readiness report:</strong> Review your 0–100 scorecard and country benchmarks.</p>
            </div>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
              <button type="button" onClick={() => nav('/app/assessment', { replace: true })} className="btn btn-primary flex-1 justify-center">
                Start first assessment <ArrowRight size={16} />
              </button>
              <button type="button" onClick={() => nav('/app', { replace: true })} className="btn btn-outline flex-1 justify-center">
                Go to dashboard
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
