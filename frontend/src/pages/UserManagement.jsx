import { useEffect, useState } from 'react'
import { userService, analyticsService, triggerFileDownload } from '../services/api.js'
import { humanizeLabel } from '../utils/format.js'

export default function UserManagement() {
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedUser, setSelectedUser] = useState(null)

  function loadUsers(searchTerm) {
    setLoading(true)
    userService.listAllForAdmin(searchTerm)
      .then((res) => setUsers(res.data))
      .catch(() => setError("Couldn't load users."))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadUsers() }, [])

  function handleSearchSubmit(e) {
    e.preventDefault()
    loadUsers(search)
  }

  if (selectedUser) {
    return <UserDetail userId={selectedUser} onBack={() => setSelectedUser(null)} />
  }

  return (
    <div>
      <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
        <input className="input-field" style={{ maxWidth: 320 }} placeholder="Search by name or email…"
          value={search} onChange={(e) => setSearch(e.target.value)} />
        <button type="submit" className="btn-secondary">Search</button>
        {search && (
          <button type="button" className="btn-secondary" onClick={() => { setSearch(''); loadUsers(''); }}>
            Clear
          </button>
        )}
      </form>

      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}
      {loading && <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>}

      {!loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: 'var(--paper)', textAlign: 'left' }}>
                <Th>Name</Th><Th>Email</Th><Th>Joined</Th><Th>Sessions</Th><Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderTop: '1px solid var(--crease)' }}>
                  <Td style={{ fontWeight: 500 }}>{u.name}</Td>
                  <Td style={{ color: 'var(--ink-soft)' }}>{u.email}</Td>
                  <Td style={{ color: 'var(--ink-soft)' }}>
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                  </Td>
                  <Td>{u.session_count}</Td>
                  <Td>
                    <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5 }}
                      onClick={() => setSelectedUser(u.id)}>
                      View progress
                    </button>
                  </Td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr><Td colSpan={5} style={{ color: 'var(--ink-soft)', textAlign: 'center', padding: 24 }}>
                  {search ? `No users matching "${search}".` : 'No registered students yet.'}
                </Td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UserDetail({ userId, onBack }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [downloading, setDownloading] = useState(false)

  useEffect(() => {
    userService.getUserProgressForAdmin(userId)
      .then((res) => setData(res.data))
      .catch(() => setError("Couldn't load this student's progress."))
  }, [userId])

  async function downloadReport() {
    setDownloading(true)
    try {
      const res = await analyticsService.exportStudentCsv(userId)
      triggerFileDownload(res.data, `${data.user.name.replace(/\s+/g, '_')}_report.csv`)
    } catch {
      setError('Could not generate the report.')
    } finally {
      setDownloading(false)
    }
  }

  if (error) return <div><button className="btn-secondary" onClick={onBack}>&larr; Back</button><p className="error-text" style={{ marginTop: 16 }}>{error}</p></div>
  if (!data) return <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>

  return (
    <div>
      <button className="btn-secondary" style={{ marginBottom: 16 }} onClick={onBack}>&larr; Back to user list</button>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h3 style={{ fontSize: 18 }}>{data.user.name}</h3>
          <p style={{ color: 'var(--ink-soft)', fontSize: 13.5 }}>{data.user.email}</p>
        </div>
        <button className="btn-primary" onClick={downloadReport} disabled={downloading}>
          {downloading ? 'Preparing…' : 'Download CSV report'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 28 }}>
        <Stat label="Origami completed" value={data.progress.origami_completed} />
        <Stat label="Steps completed" value={data.progress.steps_completed} />
        <Stat label="Fold accuracy" value={data.progress.fold_accuracy != null ? `${data.progress.fold_accuracy}%` : '—'} />
        <Stat label="Total sessions" value={data.progress.sessions} />
      </div>

      <h3 style={{ fontSize: 15, marginBottom: 12 }}>Session history</h3>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: 'var(--paper)', textAlign: 'left' }}>
              <Th>Started</Th><Th>Status</Th><Th>Steps</Th><Th>Accuracy</Th><Th>Attempts</Th>
            </tr>
          </thead>
          <tbody>
            {data.sessions.map((s) => (
              <tr key={s._id} style={{ borderTop: '1px solid var(--crease)' }}>
                <Td>{s.start_time ? new Date(s.start_time).toLocaleString() : '—'}</Td>
                <Td style={{ textTransform: 'capitalize' }}>{humanizeLabel(s.status)}</Td>
                <Td>{s.completed_steps} / {s.total_steps}</Td>
                <Td>{s.fold_accuracy != null ? `${s.fold_accuracy}%` : '—'}</Td>
                <Td>{s.total_attempts || 0}</Td>
              </tr>
            ))}
            {data.sessions.length === 0 && (
              <tr><Td colSpan={5} style={{ color: 'var(--ink-soft)', textAlign: 'center', padding: 20 }}>
                No sessions yet.
              </Td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 20 }}>{value}</div>
    </div>
  )
}
function Th({ children }) {
  return <th style={{ padding: '10px 16px', fontSize: 12, color: 'var(--ink-soft)', fontWeight: 500 }}>{children}</th>
}
function Td({ children, ...props }) {
  return <td style={{ padding: '10px 16px' }} {...props}>{children}</td>
}
