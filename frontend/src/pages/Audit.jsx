import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Search } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { Badge, Card, Disclaimer, Page, PageHeader, fadeUp, stagger } from '../components/ui'

const tone = (a) => (a.includes('DECISION') ? 'emerald' : a.includes('UPDATED') ? 'amber' : 'blue')
const label = (a) => a.replaceAll('_', ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())

export default function Audit() {
  const { audit, assessment, assessments, selectAssessment } = useApp()
  const [q, setQ] = useState('')
  const rows = useMemo(
    () =>
      audit.filter((e) =>
        [e.event_type, e.actor_id, e.event_hash].join(' ').toLowerCase().includes(q.toLowerCase())
      ),
    [audit, q]
  )

  const exportCsv = () => {
    const esc = (v) => '"' + String(v).replaceAll('"', '""') + '"'
    const csv = [
      'Time,EventType,ActorId,ChainValid,EventHash',
      ...rows.map((e) => [e.created_at, e.event_type, e.actor_id, e.chain_valid, e.event_hash].map(esc).join(',')),
    ].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'resora-audit-log.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Page>
      <PageHeader title="Audit logs" subtitle={`SHA-256 hash-chained audit trail for ${assessment?.name || 'selected assessment'}.`}>
        <div className="flex flex-wrap gap-2">
          {assessments.length > 1 && (
            <select
              aria-label="Select assessment audit"
              className="input w-auto bg-white text-sm"
              value={assessment?.id || ''}
              onChange={(e) => selectAssessment(e.target.value)}
            >
              {assessments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.business_name} ({item.status})
                </option>
              ))}
            </select>
          )}
          <button onClick={exportCsv} className="btn btn-ghost"><Download size={16} />Export CSV</button>
        </div>
      </PageHeader>
      <Disclaimer>
        Backend-verified SHA-256 hash chain. Limitation: database-level hash chaining detects intra-sequence tampering but does not prevent privileged database admin rewrites without external WORM storage.
      </Disclaimer>
      <Card className="p-3 sm:p-5">
        <div className="relative mb-4 max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search event type or hash" aria-label="Search audit log" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead><tr><th className="th">Time</th><th className="th">Event</th><th className="th">Integrity</th><th className="th">Event Hash</th></tr></thead>
            <motion.tbody variants={stagger(0.03)} initial="hidden" animate="show">
              {rows.length ? rows.map((e) => (
                <motion.tr key={e.id} variants={fadeUp} className="transition hover:bg-emerald-50/50">
                  <td className="td whitespace-nowrap tabular-nums text-slate-500">{new Date(e.created_at).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</td>
                  <td className="td"><Badge tone={tone(e.event_type)}>{label(e.event_type)}</Badge></td>
                  <td className="td"><Badge tone={e.chain_valid ? 'emerald' : 'red'}>{e.chain_valid ? 'CHAIN VALID' : 'TAMPERED'}</Badge></td>
                  <td className="td font-mono text-xs text-slate-500">{e.event_hash.slice(0, 24)}...</td>
                </motion.tr>
              )) : <tr><td className="td" colSpan="4">No audit events found for this assessment.</td></tr>}
            </motion.tbody>
          </table>
        </div>
      </Card>
    </Page>
  )
}
