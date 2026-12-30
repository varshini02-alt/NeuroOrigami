import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { sessionService } from '../services/api.js'

export default function FinalReport() {
  const { sessionId } = useParams()
  const [session, setSession] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    sessionService.get(sessionId).then((res) => setSession(res.data)).catch(() => {})
  }, [sessionId])

  if (!session) return <div className="page-shell">Loading report…</div>

  return (
    <div className="page-shell" style={{ maxWidth: 520, textAlign: 'center' }}>
      <h2 style={{ marginBottom: 8 }}>Great job! Session complete.</h2>
      <p style={{ color: 'var(--ink-soft)', marginBottom: 32 }}>Here's how this session went.</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 14, marginBottom: 32 }}>
        <Stat label="Steps completed" value={`${session.completed_steps} / ${session.total_steps}`} />
        <Stat label="Fold accuracy" value={session.fold_accuracy != null ? `${session.fold_accuracy}%` : '—'} />
        <Stat label="Total attempts" value={session.total_attempts} />
        <Stat label="Mistakes" value={session.incorrect_attempts} />
        <Stat label="Most difficult step" value={session.difficult_steps?.[0] ?? '—'} />
        <Stat label="Time" value={session.total_time ? `${Math.round(session.total_time / 60)} min` : '—'} />
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button className="btn-secondary" onClick={() => navigate('/dashboard')}>Back to dashboard</button>
        <button className="btn-primary" onClick={() => navigate(`/origami/${session.origami_id}`)}>Try again</button>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="card" style={{ textAlign: 'left' }}>
      <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 20 }}>{value}</div>
    </div>
  )
}
