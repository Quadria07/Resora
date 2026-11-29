// Backend contract for FastAPI. Set VITE_API_URL to turn it on.
// Today only POST /assessments is called (fire-and-forget); auth, reads and audit stay local until the
// backend schemas are shared. Change the paths below to match the real API.
import axios from 'axios'

const base = import.meta.env.VITE_API_URL
export const http = base ? axios.create({ baseURL: base, timeout: 15000 }) : null
export const isLive = !!http

export const ENDPOINTS = {
  login: '/auth/login',
  register: '/auth/register',
  assessments: '/assessments',
  auditLogs: '/audit-logs',
}

export async function syncAssessment(data) {
  if (!http) return { synced: false }
  await http.post(ENDPOINTS.assessments, data)
  return { synced: true }
}
