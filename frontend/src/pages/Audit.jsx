import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { ROLES } from '../lib/seed'
import { Badge, Card, Disclaimer, Page, PageHeader, fadeUp, stagger } from '../components/ui'

const tone = (a) => (a.startsWith('LOGIN') || a.startsWith('LOGOUT') || a === 'REGISTER' ? 'slate' : a.includes('RISK') ? 'amber' : a.includes('SIMULATION') ? 'blue' : 'emerald')
const label = (a) => a.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())

export default function Audit() {
  const { audit } = useApp()
  const [q, setQ] = useState('')
  const rows = useMemo(() => audit.filter((e) => [e.action, e.detail, e.actor, e.role].join(' ').toLowerCase().includes(q.toLowerCase())), [audit, q])

  const exportCsv = () => {
    const esc = (v) => '"' + String(v).replaceAll('"', '""') + '"'
    const csv = ['Time,Action,Detail,User,Role', ...rows.map((e) => [e.ts, e.action, e.detail, e.actor, e.role].map(esc).join(','))].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a'); a.href = url; a.download = 'verdantcredit-audit-log.csv'; a.click(); URL.revokeObjectURL(url)
  }

  return (
    <Page>
      <PageHeader title="Audit logs" subtitle="A record of important actions: who did what, and when.">
        <button onClick={exportCsv} className="btn btn-ghost"><Download size={16} />Export CSV</button>
      </PageHeader>
      <Disclaimer>Demo log stored in this browser. In production the backend should write and protect these records.</Disclaimer>
      <Card className="p-3 sm:p-5">
        <div className="relative mb-4 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search actions, users, details" aria-label="Search audit log" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr><th className="th">Time</th><th className="th">Action</th><th className="th">Detail</th><th className="th">User</th></tr></thead>
            <motion.tbody variants={stagger(0.03)} initial="hidden" animate="show">
              {rows.length ? rows.map((e) => (
                <motion.tr key={e.id} variants={fadeUp} className="transition hover:bg-emerald-50/50">
                  <td className="td whitespace-nowrap tabular-nums text-slate-500">{new Date(e.ts).toLocaleString('en-GH', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="td"><Badge tone={tone(e.action)}>{label(e.action)}</Badge></td>
                  <td className="td">{e.detail}</td>
                  <td className="td font-semibold">{e.actor} <span className="font-normal text-slate-400">{ROLES[e.role] ? `· ${ROLES[e.role]}` : ''}</span></td>
                </motion.tr>
              )) : <tr><td className="td" colSpan="4">No entries match your search.</td></tr>}
            </motion.tbody>
          </table>
        </div>
      </Card>
    </Page>
  )
}
