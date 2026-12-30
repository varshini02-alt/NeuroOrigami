import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { analyticsService } from '../services/api.js'
import OrigamiManagement from './OrigamiManagement.jsx'
import UserManagement from './UserManagement.jsx'
import Reports from './Reports.jsx'
import AIAnalytics from './AIAnalytics.jsx'
import SessionAnalytics from './SessionAnalytics.jsx'

const SECTIONS = ['Overview', 'User management', 'Origami & step management', 'Learning & AI analytics', 'Reports']

export default function AdminDashboard() {
  const [active, setActive] = useState('Overview')
  const [overview, setOverview] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    analyticsService.admin().then((res) => setOverview(res.data)).catch(() => {})
  }, [])

  function logout() {
    localStorage.clear()
    navigate('/')
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', minHeight: '100vh' }}>
      <div style={{ background: 'var(--indigo-deep)', color: '#fff', padding: 24 }}>
        <h3 style={{ color: '#fff', marginBottom: 24 }}>NeuroOrigami<br /><span style={{ fontSize: 12, opacity: 0.7 }}>Admin</span></h3>
        {SECTIONS.map((s) => (
          <div key={s} onClick={() => setActive(s)}
            style={{
              padding: '10px 12px', borderRadius: 8, marginBottom: 4, fontSize: 13.5, cursor: 'pointer',
              background: active === s ? 'rgba(255,255,255,0.1)' : 'transparent',
            }}>
            {s}
          </div>
        ))}
        <div onClick={logout} style={{ marginTop: 24, fontSize: 13.5, opacity: 0.7, cursor: 'pointer' }}>Log out</div>
      </div>

      <div style={{ padding: 32 }}>
        <h2 style={{ marginBottom: 24 }}>{active}</h2>

        {active === 'Overview' && overview && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
            <Metric label="Total users" value={overview.total_users} />
            <Metric label="Total sessions" value={overview.total_sessions} />
            <Metric label="Completed sessions" value={overview.completed_sessions} />
            <Metric label="Avg fold accuracy" value={overview.average_fold_accuracy != null ? `${overview.average_fold_accuracy}%` : 'No completed sessions yet'} />
          </div>
        )}

        {active === 'Learning & AI analytics' && (
          <>
            <AIAnalytics />
            <div style={{ marginTop: 32, paddingTop: 24, borderTop: '1px solid var(--crease)' }}>
              <h3 style={{ fontSize: 18, marginBottom: 16 }}>Session &amp; engagement analytics</h3>
              <SessionAnalytics />
            </div>
          </>
        )}

        {active === 'Origami & step management' && <OrigamiManagement />}
        {active === 'User management' && <UserManagement />}
        {active === 'Reports' && <Reports />}
      </div>
    </div>
  )
}

function Metric({ label, value }) {
  return (
    <div className="card">
      <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 22 }}>{value}</div>
    </div>
  )
}
