import { Route, Routes, Navigate } from 'react-router-dom'
import { RequireAuth, RequireRole } from './components/Guards'
import AppLayout from './components/AppLayout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Assessment from './pages/Assessment'
import Risk from './pages/Risk'
import Simulator from './pages/Simulator'
import Dscr from './pages/Dscr'
import Readiness from './pages/Readiness'
import Audit from './pages/Audit'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="assessment" element={<RequireRole roles={['applicant']}><Assessment /></RequireRole>} />
        <Route path="risk" element={<Risk />} />
        <Route path="simulator" element={<RequireRole roles={['applicant']}><Simulator /></RequireRole>} />
        <Route path="dscr" element={<Dscr />} />
        <Route path="readiness" element={<Readiness />} />
        <Route path="audit" element={<RequireRole roles={['reviewer', 'admin']}><Audit /></RequireRole>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
