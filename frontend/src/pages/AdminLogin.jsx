import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/api.js'

export default function AdminLogin() {
  const [adminId, setAdminId] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const { data } = await authService.loginAdmin({ admin_id: adminId, password })
      localStorage.setItem('neuroorigami_token', data.access_token)
      localStorage.setItem('neuroorigami_role', 'admin')
      navigate('/admin/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || 'Incorrect Admin ID or password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page-shell" style={{ maxWidth: 400 }}>
      <a onClick={() => navigate('/')}
        style={{ fontSize: 13.5, color: 'var(--ink-soft)', cursor: 'pointer', display: 'inline-block', marginBottom: 20 }}>
        ← Back to home
      </a>
      <h2 style={{ marginBottom: 24 }}>Admin login</h2>
      <form onSubmit={handleSubmit}>
        <label style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>Admin ID</label>
        <input className="input-field" style={{ marginTop: 6, marginBottom: 16 }}
          value={adminId} onChange={(e) => setAdminId(e.target.value)} placeholder="Admin ID" />

        <label style={{ fontSize: 13.5, color: 'var(--ink-soft)' }}>Password</label>
        <input className="input-field" style={{ marginTop: 6, marginBottom: 8 }}
          type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />

        {error && <div className="error-text">{error}</div>}

        <button className="btn-primary" style={{ width: '100%', marginTop: 20 }} disabled={loading}>
          {loading ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </div>
  )
}
