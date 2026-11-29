import { Navigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Lock } from 'lucide-react'
import { useApp } from '../context/AppContext'

export function RequireAuth({ children }) {
  const { user } = useApp()
  const loc = useLocation()
  return user ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />
}

export function RequireRole({ roles, children }) {
  const { user } = useApp()
  if (roles.includes(user.role)) return children
  return (
    <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto mt-16 max-w-md rounded-2xl bg-white p-8 text-center text-slate-900">
      <Lock className="mx-auto mb-3 text-slate-400" size={36} />
      <h2 className="text-xl font-extrabold">Restricted page</h2>
      <p className="mt-2 text-sm text-slate-600">Your role ({user.role}) cannot open this page. Log in as an analyst or underwriter to view the audit log.</p>
    </motion.div>
  )
}
