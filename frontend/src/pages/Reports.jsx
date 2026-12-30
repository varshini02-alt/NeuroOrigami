import { useEffect, useState } from 'react'
import { analyticsService, userService, triggerFileDownload } from '../services/api.js'

export default function Reports() {
  const [overview, setOverview] = useState(null)
  const [users, setUsers] = useState([])
  const [selectedUserId, setSelectedUserId] = useState('')
  const [error, setError] = useState('')
  const [downloadingSystem, setDownloadingSystem] = useState(false)
  const [downloadingStudent, setDownloadingStudent] = useState(false)

  useEffect(() => {
    analyticsService.admin().then((res) => setOverview(res.data)).catch(() => {})
    userService.listAllForAdmin().then((res) => setUsers(res.data)).catch(() => {})
  }, [])

  async function downloadSystemReport() {
    setDownloadingSystem(true)
    setError('')
    try {
      const res = await analyticsService.exportSystemCsv()
      triggerFileDownload(res.data, 'neuroorigami_system_report.csv')
    } catch {
      setError('Could not generate the system report.')
    } finally {
      setDownloadingSystem(false)
    }
  }

  async function downloadStudentReport() {
    if (!selectedUserId) return
    setDownloadingStudent(true)
    setError('')
    try {
      const res = await analyticsService.exportStudentCsv(selectedUserId)
      const student = users.find((u) => u.id === selectedUserId)
      triggerFileDownload(res.data, `${(student?.name || 'student').replace(/\s+/g, '_')}_report.csv`)
    } catch {
      setError('Could not generate that student\'s report.')
    } finally {
      setDownloadingStudent(false)
    }
  }

  return (
    <div>
      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}

      <div className="card" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 16, marginBottom: 6 }}>Overall system report</h3>
        <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, marginBottom: 18 }}>
          One row per completed session across all students -- accuracy, attempts, timing, and difficulty.
          Exports as CSV, ready to open in Excel or Sheets.
        </p>

        {overview && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 20 }}>
            <Stat label="Total sessions" value={overview.total_sessions} />
            <Stat label="Completed sessions" value={overview.completed_sessions} />
            <Stat label="Avg fold accuracy" value={overview.average_fold_accuracy != null ? `${overview.average_fold_accuracy}%` : 'No completed sessions yet'} />
            <Stat label="Total students" value={overview.total_users} />
          </div>
        )}

        <button className="btn-primary" onClick={downloadSystemReport} disabled={downloadingSystem}>
          {downloadingSystem ? 'Preparing…' : 'Download system report (CSV)'}
        </button>
      </div>

      <div className="card">
        <h3 style={{ fontSize: 16, marginBottom: 6 }}>Individual student report</h3>
        <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, marginBottom: 18 }}>
          Every session (completed or in progress) for one student, with per-session accuracy and timing.
        </p>

        <div style={{ display: 'flex', gap: 10 }}>
          <select className="input-field" style={{ maxWidth: 320 }} value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}>
            <option value="">Select a student…</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
          <button className="btn-primary" onClick={downloadStudentReport} disabled={!selectedUserId || downloadingStudent}>
            {downloadingStudent ? 'Preparing…' : 'Download student report (CSV)'}
          </button>
        </div>

        {users.length === 0 && (
          <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginTop: 14 }}>No registered students yet.</p>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div style={{ background: 'var(--paper)', borderRadius: 10, padding: 14 }}>
      <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 20 }}>{value}</div>
    </div>
  )
}
