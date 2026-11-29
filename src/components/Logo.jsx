import { Link } from 'react-router-dom'

export default function Logo({ to = '/', dark = false }) {
  return (
    <Link to={to} className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
      <span className="grid h-9 w-9 place-content-center rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-lg shadow-emerald-500/30">
        <svg viewBox="0 0 32 32" className="h-5 w-5"><path d="M7 8c9 0 16 4.5 16 13-9 0-16-4.5-16-13z" fill="#060f1e" /><path d="M7 8c4.5 4.5 9 9 11 13" stroke="#34d399" strokeWidth="1.8" fill="none" /></svg>
      </span>
      <span className={dark ? 'text-navy-950' : 'text-white'}>Resora<span className="text-emerald-400">Credit</span></span>
    </Link>
  )
}
