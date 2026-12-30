import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { userService, sessionService } from '../services/api.js'
import '../styles/pages.css'

const DIFFICULTIES = [
  { level: 'easy', label: 'Easy', bg: '#EAF2E9', art: 'tulip' },
  { level: 'medium', label: 'Medium', bg: '#EFEBFA', art: 'boat' },
  { level: 'hard', label: 'Hard', bg: '#FBEBE7', art: 'butterfly' },
]

function DiffArt({ kind }) {
  if (kind === 'tulip') return <svg viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F0997B" /><polygon points="28,46 40,28 28,26 16,28" fill="#D85A30" /></svg>
  if (kind === 'boat') return <svg viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#85B7EB" /><polygon points="12,38 28,26 44,38" fill="#378ADD" /></svg>
  return <svg viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#ED93B1" /><polygon points="28,8 28,48 12,28" fill="#D4537E" /></svg>
}

// Small welcome illustration: a crane on a stack of paper.
function WelcomeIllo() {
  return (
    <svg width="120" height="100" viewBox="0 0 120 100">
      <rect x="24" y="80" width="72" height="10" rx="2" fill="#F0997B" />
      <rect x="30" y="70" width="72" height="10" rx="2" fill="#85B7EB" />
      <rect x="26" y="60" width="72" height="10" rx="2" fill="#7FA987" />
      <g transform="translate(60,30)">
        <polygon points="0,-24 30,10 0,40 -30,10" fill="#EEEDFE" />
        <polygon points="0,-24 0,40 -30,10" fill="#CECBF6" />
        <polygon points="0,-24 22,2 0,10" fill="#fff" opacity="0.85" />
        <polygon points="0,-24 -22,2 0,10" fill="#D9D5F2" />
      </g>
    </svg>
  )
}

export default function UserDashboard() {
  const [user, setUser] = useState(null)
  const [progress, setProgress] = useState(null)
  const [activeSession, setActiveSession] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    const stored = localStorage.getItem('neuroorigami_user')
    if (stored) setUser(JSON.parse(stored))
    userService.getProgress().then((res) => setProgress(res.data)).catch(() => {})
    sessionService.getActive().then((res) => setActiveSession(res.data.active_session)).catch(() => {})
  }, [])

  function logout() {
    localStorage.clear()
    navigate('/')
  }

  return (
    <div className="np-page">
      <svg className="np-scatter drift" style={{ top: 120, right: 50 }} width="40" height="40" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#F4C0D1" /></svg>
      <svg className="np-scatter drift" style={{ bottom: 100, left: 40, animationDelay: '1.3s' }} width="34" height="34" viewBox="0 0 56 56"><polygon points="10,36 28,16 46,36" fill="#C0DD97" /></svg>
      <svg className="np-scatter" style={{ bottom: 60, right: 90 }} width="30" height="30" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#B5D4F4" /></svg>

      <div className="np-topbar">
        <div className="np-logo">
          <svg width="28" height="28" viewBox="0 0 40 40"><polygon points="20,3 34,20 20,37 6,20" fill="var(--indigo)" /><polygon points="20,3 20,37 6,20" fill="var(--indigo-deep)" /></svg>
          <div>
            <div className="np-logo-text">Neuro<b>Origami</b></div>
            <div className="np-logo-sub">AI Learning Assistant</div>
          </div>
        </div>
      </div>

      <div className="np-content">
        {/* welcome banner */}
        <div className="dash-welcome">
          <div>
            <h1>Welcome back, {user?.name || 'Student'}!</h1>
            <p>Let's fold, learn, and grow with confidence.</p>
            <span className="dash-script">small folds, big dreams</span>
          </div>
          <div className="dash-welcome-illo"><WelcomeIllo /></div>
          <button className="dash-logout" onClick={logout}>Log out</button>
        </div>

        {/* resume card with fold-progress visual */}
        {activeSession && (
          <div className="dash-resume">
            <div className="dash-resume-left">
              <div className="dash-resume-folds">
                <svg width="26" height="26" viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" fill="#fff" stroke="var(--crease)" strokeDasharray="2 2" /></svg>
                <svg width="26" height="26" viewBox="0 0 40 40"><polygon points="20,6 34,34 6,34" fill="#B5D4F4" /></svg>
                <svg width="26" height="26" viewBox="0 0 40 40"><polygon points="8,26 20,12 32,26" fill="#85B7EB" /><polygon points="11,26 20,16 29,26" fill="#378ADD" /></svg>
              </div>
              <div>
                <div className="dash-resume-label">Continue where you left off</div>
                <div className="dash-resume-title">{activeSession.origami_name} — step {activeSession.completed_steps} of {activeSession.total_steps}</div>
              </div>
            </div>
            <button className="np-btn-primary" onClick={() => navigate(`/session/${activeSession.session_id}`)}>Continue learning →</button>
          </div>
        )}

        {/* difficulty */}
        <h3 className="dash-section-title">Choose your difficulty</h3>
        <div className="dash-diff-grid">
          {DIFFICULTIES.map((d) => (
            <div key={d.level} className="dash-diff-card" style={{ background: d.bg }} onClick={() => navigate(`/difficulty/${d.level}`)}>
              <div>
                <h3 style={{ textTransform: 'capitalize', marginBottom: 0 }}>{d.label}</h3>
              </div>
              <DiffArt kind={d.art} />
            </div>
          ))}
        </div>

        {/* progress */}
        {progress && (
          <div className="dash-progress-card">
            <h3>My progress</h3>
            <div className="dash-stat-grid">
              <div className="dash-stat">
                <div className="dash-stat-icon" style={{ background: '#EAE8F7', color: 'var(--indigo)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 3l2.5 6 6.5.5-5 4.5 1.5 6.5L12 17l-5.5 3.5L8 14 3 9.5 9.5 9z" /></svg></div>
                <div className="dash-stat-label">Origami completed</div>
                <div className="dash-stat-value">{progress.origami_completed}</div>
              </div>
              <div className="dash-stat">
                <div className="dash-stat-icon" style={{ background: '#EAF2E9', color: 'var(--sage-deep)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M5 12l4 4 10-10" /></svg></div>
                <div className="dash-stat-label">Steps completed</div>
                <div className="dash-stat-value">{progress.steps_completed}</div>
              </div>
              <div className="dash-stat">
                <div className="dash-stat-icon" style={{ background: '#FBEBE7', color: 'var(--coral-deep)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /></svg></div>
                <div className="dash-stat-label">Fold accuracy</div>
                <div className="dash-stat-value">{progress.fold_accuracy != null ? `${progress.fold_accuracy}%` : '—'}</div>
              </div>
              <div className="dash-stat">
                <div className="dash-stat-icon" style={{ background: '#EDEDF4', color: 'var(--ink)' }}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 19V9M11 19V5M18 19v-7" /></svg></div>
                <div className="dash-stat-label">Sessions</div>
                <div className="dash-stat-value">{progress.sessions}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
 