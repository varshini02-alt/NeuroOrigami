import { useEffect, useState } from 'react'
import api from '../services/api.js'

export default function SessionAnalytics() {
  const [sessions, setSessions] = useState(null)
  const [engagement, setEngagement] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/api/analytics/charts/sessions').then((r) => setSessions(r.data)).catch(() => {}),
      api.get('/api/analytics/charts/engagement').then((r) => setEngagement(r.data)).catch(() => {}),
    ]).finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>
  if (!sessions) return <p style={{ color: 'var(--ink-soft)' }}>Couldn't load session analytics.</p>

  const cvi = sessions.completed_vs_incomplete || { completed: 0, incomplete: 0 }
  const cviTotal = cvi.completed + cvi.incomplete

  return (
    <div>
      {/* summary stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        <Stat label="Total sessions" value={sessions.total_sessions} accent="var(--indigo)" />
        <Stat label="Completed" value={cvi.completed} accent="var(--sage-deep)" />
        <Stat label="Avg steps / session" value={sessions.avg_steps_completed} accent="var(--coral-deep)" />
        <Stat label="Avg duration" value={`${sessions.avg_session_duration_min} min`} accent="var(--ink)" />
      </div>

      {/* sessions over time */}
      <ChartCard title="Sessions over time" subtitle="Total sessions started each day, and how many were completed.">
        {sessions.sessions_over_time?.length ? (
          <LineChart data={sessions.sessions_over_time} />
        ) : <Empty />}
      </ChartCard>

      {/* completed vs incomplete */}
      <ChartCard title="Completed vs incomplete sessions" subtitle="How many learning sessions were finished all the way through.">
        {cviTotal > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
            <StackedBar completed={cvi.completed} incomplete={cvi.incomplete} />
          </div>
        ) : <Empty />}
      </ChartCard>

      {/* origami popularity */}
      <ChartCard title="Most popular origami" subtitle="Which origami learners choose most.">
        {sessions.origami_popularity?.length ? (
          <BarChart data={sessions.origami_popularity.map((o) => ({ label: o.name, value: o.count }))} color="#7F77DD" />
        ) : <Empty />}
      </ChartCard>

      {/* engagement distribution */}
      <ChartCard title="Engagement state distribution" subtitle="How learners' engagement was read across all sessions (non-clinical signals).">
        {engagement?.engagement_distribution?.length ? (
          <BarChart
            data={engagement.engagement_distribution.map((e) => ({ label: humanize(e.state), value: e.count }))}
            color="#7FA987"
          />
        ) : <Empty message="No engagement data recorded yet." />}
      </ChartCard>
    </div>
  )
}

function humanize(s) {
  if (!s) return '—'
  const t = String(s).replace(/_/g, ' ')
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/* ---------- chart pieces (pure SVG/CSS) ---------- */

function Stat({ label, value, accent }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${accent}` }}>
      <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 24 }}>{value}</div>
    </div>
  )
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <h3 style={{ fontSize: 15, marginBottom: 2 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 16 }}>{subtitle}</p>}
      {children}
    </div>
  )
}

function Empty({ message = 'Not enough data yet.' }) {
  return <p style={{ color: 'var(--ink-soft)', fontSize: 13, padding: '10px 0' }}>{message}</p>
}

function BarChart({ data, color = '#7F77DD' }) {
  const maxVal = Math.max(...data.map((d) => d.value), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map((d) => (
        <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 90, fontSize: 12.5, color: 'var(--ink-soft)', flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{d.label}</div>
          <div style={{ flex: 1, background: 'var(--paper-2)', borderRadius: 6, height: 22, overflow: 'hidden' }}>
            <div style={{ width: `${(d.value / maxVal) * 100}%`, height: '100%', background: color, borderRadius: 6 }} />
          </div>
          <div style={{ width: 40, fontSize: 12.5, fontWeight: 500, textAlign: 'right', flexShrink: 0 }}>{d.value}</div>
        </div>
      ))}
    </div>
  )
}

function StackedBar({ completed, incomplete }) {
  const total = completed + incomplete || 1
  const cPct = (completed / total) * 100
  return (
    <div style={{ flex: 1 }}>
      <div style={{ display: 'flex', height: 34, borderRadius: 8, overflow: 'hidden', marginBottom: 12 }}>
        <div style={{ width: `${cPct}%`, background: '#7FA987', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12.5, fontWeight: 500 }}>
          {completed > 0 && `${completed}`}
        </div>
        <div style={{ width: `${100 - cPct}%`, background: '#E88C7D', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12.5, fontWeight: 500 }}>
          {incomplete > 0 && `${incomplete}`}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 20, fontSize: 12.5 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#7FA987' }} /> Completed ({completed})</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#E88C7D' }} /> Incomplete ({incomplete})</span>
      </div>
    </div>
  )
}

// Simple line chart (SVG) for sessions over time.
function LineChart({ data }) {
  const w = 640, h = 180, pad = 30
  const maxVal = Math.max(...data.map((d) => d.total), 1)
  const xStep = data.length > 1 ? (w - pad * 2) / (data.length - 1) : 0
  const y = (v) => h - pad - (v / maxVal) * (h - pad * 2)
  const x = (i) => pad + i * xStep

  const linePath = (key) => data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(d[key])}`).join(' ')

  return (
    <div style={{ overflowX: 'auto' }}>
      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', minWidth: 400 }}>
        {/* baseline */}
        <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke="var(--crease)" />
        {/* total line */}
        <path d={linePath('total')} fill="none" stroke="#7F77DD" strokeWidth="2" />
        {/* completed line */}
        <path d={linePath('completed')} fill="none" stroke="#7FA987" strokeWidth="2" strokeDasharray="4 3" />
        {/* points */}
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={x(i)} cy={y(d.total)} r="3" fill="#7F77DD" />
            <circle cx={x(i)} cy={y(d.completed)} r="3" fill="#7FA987" />
          </g>
        ))}
        {/* x labels (show first, middle, last to avoid crowding) */}
        {data.map((d, i) => {
          if (data.length > 6 && i !== 0 && i !== data.length - 1 && i !== Math.floor(data.length / 2)) return null
          return <text key={i} x={x(i)} y={h - pad + 16} fontSize="10" fill="var(--ink-soft)" textAnchor="middle">{d.date.slice(5)}</text>
        })}
      </svg>
      <div style={{ display: 'flex', gap: 20, fontSize: 12.5, marginTop: 6 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 2, background: '#7F77DD', display: 'inline-block' }} /> Total</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 2, background: '#7FA987', display: 'inline-block' }} /> Completed</span>
      </div>
    </div>
  )
}
