import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import AuthShell from '../components/AuthShell'
import { Field, PasswordField } from '../components/ui'

const DEMOS = [['Business owner', 'owner@verdant.demo'], ['Analyst', 'analyst@verdant.demo'], ['Underwriter', 'underwriter@verdant.demo']]

export default function Login() {
  const { user, login } = useApp()
  const nav = useNavigate()
  const loc = useLocation()
  const [f, setF] = useState({ email: '', pw: '' })
  const [err, setErr] = useState({})
  if (user) return <Navigate to="/app" replace />

  const go = (email, pw) => {
    const e = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid email address.'
    if (!pw) e.pw = 'Enter your password.'
    setErr(e)
    if (Object.keys(e).length) return
    try { login(email, pw); nav(loc.state?.from || '/app', { replace: true }) } catch (x) { setErr({ form: x.message }) }
  }

  return (
    <AuthShell title="Welcome back" subtitle="Log in to continue your financing assessment.">
      <form noValidate onSubmit={(e) => { e.preventDefault(); go(f.email, f.pw) }}>
        <Field id="email" label="Email" type="email" autoComplete="email" value={f.email} error={err.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <PasswordField id="pw" label="Password" autoComplete="current-password" value={f.pw} error={err.pw} onChange={(e) => setF({ ...f, pw: e.target.value })} />
        <p role="alert" className="mb-3 min-h-5 text-sm font-medium text-red-600">{err.form}</p>
        <button className="btn btn-primary w-full">Log in</button>
      </form>
      <div className="my-5 flex items-center gap-3 text-xs text-slate-400"><span className="h-px flex-1 bg-slate-200" />Demo accounts (password demo1234)<span className="h-px flex-1 bg-slate-200" /></div>
      <div className="grid gap-2 sm:grid-cols-3">
        {DEMOS.map(([l, em]) => <button key={em} type="button" onClick={() => go(em, 'demo1234')} className="btn btn-outline px-2 text-xs">{l}</button>)}
      </div>
      <p className="mt-6 text-center text-sm text-slate-600">New here? <Link to="/register" className="font-bold text-emerald-700 hover:underline">Create an account</Link></p>
    </AuthShell>
  )
}
