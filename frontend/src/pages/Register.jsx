import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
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
  if (user) return <Navigate to="/app" replace />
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
    try {
      await register(f)
      nav('/app', { replace: true })
    } catch (z) {
      setErr({ form: extractApiError(z, 'Could not create account.') })
    } finally {
      setBusy(false)
    }
  }

  return (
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
  )
}
