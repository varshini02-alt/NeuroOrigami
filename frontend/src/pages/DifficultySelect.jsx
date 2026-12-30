import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { origamiService } from '../services/api.js'
import '../styles/pages.css'

function useReveal() {
  const ref = useRef(null)
  const [v, setV] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(true); return }
    const n = ref.current; if (!n) return
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setV(true); o.unobserve(e.target) } }, { threshold: 0.1 })
    o.observe(n); return () => o.disconnect()
  }, [])
  return [ref, v]
}

const LEVEL_COPY = {
  easy: { title: 'Easy origami', blurb: 'Gentle, few-fold projects — the perfect place to begin if origami is new to you.' },
  medium: { title: 'Medium origami', blurb: 'A few more folds and a bit more shaping, once you have the basics down.' },
  hard: { title: 'Hard origami', blurb: 'Symmetry, reverse folds, and patience — for when you\'re ready for a real challenge.' },
}

// Small per-origami icon used on the cards.
function CardArt({ name }) {
  const n = (name || '').toLowerCase()
  if (n.includes('boat')) return <svg className="ds-card-illo" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#85B7EB" /><polygon points="12,38 28,26 44,38" fill="#378ADD" /></svg>
  if (n.includes('tulip')) return <svg className="ds-card-illo" viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F0997B" /><polygon points="28,46 40,28 28,26 16,28" fill="#D85A30" /></svg>
  if (n.includes('butterfly')) return <svg className="ds-card-illo" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#ED93B1" /><polygon points="28,8 28,48 12,28" fill="#D4537E" /></svg>
  if (n.includes('frog')) return <svg className="ds-card-illo" viewBox="0 0 56 56"><polygon points="10,36 28,16 46,36" fill="#97C459" /><polygon points="16,36 28,44 40,36" fill="#639922" /></svg>
  return <svg className="ds-card-illo" viewBox="0 0 56 56"><polygon points="28,6 50,28 28,50 6,28" fill="#7F77DD" /></svg>
}

// A cheerful scene illustration for the top of the page.
function DifficultyScene() {
  return (
    <svg viewBox="0 0 260 150" width="260" height="150">
      {/* backdrop */}
      <ellipse cx="130" cy="120" rx="120" ry="20" fill="var(--paper-2)" />
      {/* stacked books */}
      <rect x="20" y="96" width="70" height="14" rx="3" fill="#F0997B" />
      <rect x="26" y="82" width="70" height="14" rx="3" fill="#7FA987" />
      <rect x="22" y="68" width="70" height="14" rx="3" fill="#85B7EB" />
      {/* crane on the books */}
      <g transform="translate(55,40)"><polygon points="0,0 26,18 0,36 -26,18" fill="#EEEDFE" /><polygon points="0,0 0,36 -26,18" fill="#CECBF6" /><polygon points="0,0 18,10 0,18" fill="#7F77DD" /></g>
      {/* tulip in a pot */}
      <rect x="185" y="100" width="30" height="18" rx="3" fill="#C96A5C" />
      <rect x="197" y="70" width="6" height="32" fill="#639922" />
      <polygon points="200,50 214,72 200,74 186,72" fill="#F0997B" />
      <polygon points="200,88 214,72 200,70 186,72" fill="#D85A30" />
      {/* little plant */}
      <path d="M235 118 Q230 96 240 88 Q236 104 244 110 Q238 108 235 118Z" fill="#7FA987" />
    </svg>
  )
}

export default function DifficultySelect() {
  const { level } = useParams()
  const [origamis, setOrigamis] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [gridRef, gridVisible] = useReveal()

  useEffect(() => {
    origamiService.list(level)
      .then((res) => setOrigamis(res.data))
      .catch(() => setError("Couldn't load the origami list. Check that the backend is running."))
      .finally(() => setLoading(false))
  }, [level])

  const copy = LEVEL_COPY[level] || { title: `${level} origami`, blurb: '' }

  return (
    <div className="np-page">
      <svg className="np-scatter drift" style={{ top: 100, left: 40 }} width="42" height="42" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#B5D4F4" /></svg>
      <svg className="np-scatter drift" style={{ top: 180, right: 60, animationDelay: '1s' }} width="36" height="36" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#F4C0D1" /></svg>
      <svg className="np-scatter drift" style={{ bottom: 90, left: 90, animationDelay: '1.4s' }} width="34" height="34" viewBox="0 0 56 56"><polygon points="10,36 28,16 46,36" fill="#C0DD97" /></svg>
      <svg className="np-scatter" style={{ bottom: 140, right: 50 }} width="30" height="30" viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F5C4B3" /></svg>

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
        <a className="np-back" onClick={() => navigate('/dashboard')} style={{ cursor: 'pointer' }}>← Back to dashboard</a>

        <div className="ds-hero-illo"><DifficultyScene /></div>
        <div className="ds-head">
          <h1 style={{ textTransform: 'capitalize' }}>{copy.title}</h1>
          <p>{copy.blurb}</p>
        </div>

        {loading && <p style={{ textAlign: 'center', color: 'var(--ink-soft)', marginTop: 30 }}>Loading…</p>}
        {error && <p style={{ textAlign: 'center', color: 'var(--coral-deep)', marginTop: 30 }}>{error}</p>}
        {!loading && !error && origamis.length === 0 && (
          <p className="ds-empty">No origami published at this difficulty yet. An admin can add one from the admin dashboard.</p>
        )}

        <div className={`ds-grid np-reveal ${gridVisible ? 'is-visible' : ''}`} ref={gridRef}>
          {origamis.map((o) => (
            <div key={o.id} className="ds-card" onClick={() => navigate(`/origami/${o.id}`)}>
              <CardArt name={o.name} />
              <h3>{o.name}</h3>
              <div className="ds-desc">{o.description}</div>
              <div className="ds-meta">{o.number_of_steps} steps · ~{o.estimated_minutes} min</div>
              <span className="ds-card-arrow">→</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
