import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { authService } from '../services/api.js'
import '../styles/pages.css'

// A cheerful girl-with-crane scene for the brand panel.
function AuthScene() {
  return (
    <svg className="auth-bob" viewBox="0 0 260 240" width="260" height="240">
      {/* soft backdrop */}
      <circle cx="130" cy="120" r="98" fill="rgba(255,255,255,0.08)" />
      {/* floating origami */}
      <g><polygon points="40,60 60,44 80,60" fill="#B5D4F4" opacity="0.9" /></g>
      <g><polygon points="200,70 218,54 230,70 218,86" fill="#F4C0D1" opacity="0.9" /></g>
      <g><polygon points="205,170 222,154 234,170" fill="#C0DD97" opacity="0.85" /></g>
      {/* sparkles */}
      <path d="M55 150 L58 158 L66 161 L58 164 L55 172 L52 164 L44 161 L52 158 Z" fill="rgba(255,255,255,0.5)" />
      {/* girl */}
      <ellipse cx="103" cy="150" rx="13" ry="20" fill="#4A3B32" />
      <ellipse cx="157" cy="150" rx="13" ry="20" fill="#4A3B32" />
      <circle cx="103" cy="132" r="5" fill="#E88C7D" />
      <circle cx="157" cy="132" r="5" fill="#E88C7D" />
      <circle cx="130" cy="128" r="40" fill="#4A3B32" />
      <polygon points="96,170 164,170 180,240 80,240" fill="#E88C7D" />
      <path d="M104 182 Q84 200 104 220" stroke="#F0C4A0" strokeWidth="12" strokeLinecap="round" fill="none" />
      <path d="M156 182 Q176 200 156 220" stroke="#F0C4A0" strokeWidth="12" strokeLinecap="round" fill="none" />
      <circle cx="130" cy="136" r="32" fill="#F0C4A0" />
      <path d="M100 128 Q130 100 160 128 L160 138 Q130 114 100 138 Z" fill="#4A3B32" />
      <circle cx="110" cy="146" r="6" fill="#E88C7D" opacity="0.4" />
      <circle cx="150" cy="146" r="6" fill="#E88C7D" opacity="0.4" />
      <circle cx="119" cy="136" r="3.5" fill="#2B2A4A" />
      <circle cx="141" cy="136" r="3.5" fill="#2B2A4A" />
      <path d="M119 150 Q130 160 141 150" stroke="#2B2A4A" strokeWidth="3" strokeLinecap="round" fill="none" />
      {/* crane held in hands */}
      <g transform="translate(130,208) scale(0.4)">
        <polygon points="0,-40 46,10 0,60 -46,10" fill="#EEEDFE" />
        <polygon points="0,-40 0,60 -46,10" fill="#CECBF6" />
        <polygon points="0,-40 32,0 0,10" fill="#7F77DD" />
        <polygon points="0,-40 -32,0 0,10" fill="#534AB7" />
      </g>
    </svg>
  )
}

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (!email || !password) {
      setError('Enter your email and password.')
      return
    }
    setLoading(true)
    try {
      const { data } = await authService.loginUser({ email, password })
      localStorage.setItem('neuroorigami_token', data.access_token)
      localStorage.setItem('neuroorigami_role', 'user')
      localStorage.setItem('neuroorigami_user', JSON.stringify(data.user))
      navigate('/dashboard')
    } catch (err) {
      setError(err.response?.data?.detail || "Couldn't log in. Try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-shell">
      {/* left brand panel */}
      <div className="auth-brand">
        <svg className="auth-scatter drift" style={{ top: 90, right: 40 }} width="34" height="34" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#B5D4F4" /></svg>
        <svg className="auth-scatter drift" style={{ bottom: 120, left: 36, animationDelay: '1.2s' }} width="30" height="30" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#F4C0D1" /></svg>

        <div className="auth-brand-logo">
          <svg width="28" height="28" viewBox="0 0 40 40"><polygon points="20,3 34,20 20,37 6,20" fill="#fff" opacity="0.92" /><polygon points="20,3 20,37 6,20" fill="#D9D5F2" /></svg>
          <div>
            <div className="auth-brand-logo-text">NeuroOrigami</div>
            <div className="auth-brand-logo-sub">AI Learning Assistant</div>
          </div>
        </div>

        <div className="auth-brand-mid">
          <AuthScene />
          <h2>Welcome back to your folding practice.</h2>
          <p>Every session picks up exactly where you left off — same pace, same patience.</p>
          <span className="auth-brand-script">small folds, big steps</span>
        </div>

        <div className="auth-brand-foot">© 2026 NeuroOrigami. Learning with confidence.</div>
      </div>

      {/* right form panel */}
      <div className="auth-form-side">
        <div className="auth-card">
          <h2>Log in</h2>
          <p className="auth-sub">Good to see you again. Let's keep folding.</p>

          <form onSubmit={handleSubmit}>
            <label className="auth-label">Email</label>
            <div className="auth-input-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" />
            </div>

            <label className="auth-label">Password</label>
            <div className="auth-input-wrap">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="4" y="10" width="16" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" />
            </div>

            {error && <div className="error-text" style={{ marginBottom: 10 }}>{error}</div>}

            <button className="auth-btn" disabled={loading}>
              {loading ? 'Logging in…' : 'Log in →'}
            </button>
          </form>

          <p className="auth-foot">Don't have an account? <a href="/register">Register</a></p>
        </div>
      </div>
    </div>
  )
}
