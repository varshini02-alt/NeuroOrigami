import { useEffect, useState, useRef, Fragment } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { origamiService, sessionService } from '../services/api.js'
import '../styles/pages.css'

function useReveal() {
  const ref = useRef(null)
  const [v, setV] = useState(false)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(true); return }
    const n = ref.current; if (!n) return
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setV(true); o.unobserve(e.target) } }, { threshold: 0.15 })
    o.observe(n); return () => o.disconnect()
  }, [])
  return [ref, v]
}

// A different origami illustration per craft, so each intro page feels distinct.
function OrigamiArt({ name }) {
  const n = (name || '').toLowerCase()
  if (n.includes('boat')) return (
    <svg className="intro-main intro-bob" width="260" height="260" viewBox="0 0 200 200"><polygon points="30,130 100,70 170,130" fill="#85B7EB" /><polygon points="45,130 100,82 155,130" fill="#378ADD" /><path d="M30 135 Q50 128 70 135 T110 135 T150 135 T190 135" stroke="#B5D4F4" strokeWidth="3" fill="none" /></svg>
  )
  if (n.includes('tulip')) return (
    <svg className="intro-main intro-bob" width="260" height="260" viewBox="0 0 200 200"><polygon points="100,40 140,100 100,105 60,100" fill="#F0997B" /><polygon points="100,160 140,100 100,95 60,100" fill="#D85A30" /><rect x="96" y="105" width="8" height="55" fill="#639922" /><polygon points="100,140 80,150 100,155" fill="#7FA987" /></svg>
  )
  if (n.includes('butterfly')) return (
    <svg className="intro-main intro-bob" width="260" height="260" viewBox="0 0 200 200"><polygon points="100,30 165,100 100,115 35,100" fill="#ED93B1" /><polygon points="100,170 165,100 100,85 35,100" fill="#D4537E" /><line x1="100" y1="40" x2="100" y2="160" stroke="#8A2F52" strokeWidth="4" /></svg>
  )
  if (n.includes('frog')) return (
    <svg className="intro-main intro-bob" width="260" height="260" viewBox="0 0 200 200"><polygon points="40,130 100,60 160,130" fill="#97C459" /><polygon points="55,130 100,90 145,130" fill="#639922" /><circle cx="82" cy="95" r="7" fill="#fff" /><circle cx="118" cy="95" r="7" fill="#fff" /><circle cx="82" cy="95" r="3.5" fill="#2B2A4A" /><circle cx="118" cy="95" r="3.5" fill="#2B2A4A" /></svg>
  )
  return <svg className="intro-main intro-bob" width="260" height="260" viewBox="0 0 200 200"><polygon points="100,30 160,100 100,170 40,100" fill="#7F77DD" /><polygon points="100,30 100,170 40,100" fill="#534AB7" /></svg>
}

// A small boy character peeking in — different from the girl on the home page.
function BoyPeek() {
  return (
    <svg viewBox="0 0 120 120" width="90" height="90">
      <circle cx="60" cy="52" r="30" fill="#3A3568" />
      <circle cx="60" cy="58" r="24" fill="#F0C4A0" />
      <path d="M36 48 Q60 26 84 48 L84 40 Q60 22 36 40 Z" fill="#3A3568" />
      <circle cx="51" cy="58" r="3" fill="#2B2A4A" />
      <circle cx="69" cy="58" r="3" fill="#2B2A4A" />
      <circle cx="46" cy="64" r="4.5" fill="#E88C7D" opacity="0.4" />
      <circle cx="74" cy="64" r="4.5" fill="#E88C7D" opacity="0.4" />
      <path d="M52 70 Q60 78 68 70" stroke="#2B2A4A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <polygon points="60,86 92,110 28,110" fill="#7FA987" />
    </svg>
  )
}

export default function OrigamiIntro() {
  const { id } = useParams()
  const [origami, setOrigami] = useState(null)
  const [starting, setStarting] = useState(false)
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const [heroRef, heroVisible] = useReveal()

  useEffect(() => {
    origamiService.get(id).then((res) => setOrigami(res.data)).catch(() => setError('Could not load this origami.'))
  }, [id])

  async function handleStart() {
    setStarting(true); setError('')
    try {
      const { data } = await sessionService.create(id)
      navigate(`/session/${data.session_id}`)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not start the session.')
      setStarting(false)
    }
  }

  if (!origami) return <div className="np-page"><div className="np-content" style={{ paddingTop: 60 }}>{error || 'Loading…'}</div></div>

  const diffClass = origami.difficulty === 'easy' ? 'easy' : origami.difficulty === 'hard' ? 'hard' : 'medium'

  return (
    <div className="np-page">
      {/* scattered origami accents */}
      <svg className="np-scatter drift" style={{ top: 90, left: 30 }} width="46" height="46" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#B5D4F4" /></svg>
      <svg className="np-scatter drift" style={{ top: 200, right: 50, animationDelay: '1s' }} width="40" height="40" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#F4C0D1" /></svg>
      <svg className="np-scatter drift" style={{ bottom: 120, left: 70, animationDelay: '1.6s' }} width="38" height="38" viewBox="0 0 56 56"><polygon points="10,36 28,16 46,36" fill="#C0DD97" /></svg>
      <svg className="np-scatter" style={{ bottom: 60, right: 90 }} width="34" height="34" viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F5C4B3" /></svg>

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
        <a className="np-back" onClick={() => navigate(`/difficulty/${origami.difficulty}`)} style={{ cursor: 'pointer' }}>← Back</a>

        <div className="intro-hero np-reveal is-visible" ref={heroRef} style={{ display: 'flex', flexWrap: 'wrap', gap: 40, alignItems: 'center', justifyContent: 'center' }}>
          <div className="intro-stage" style={{ position: 'relative', minHeight: 300, minWidth: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: '1 1 300px' }}>
            <OrigamiArt name={origami.name} />
            <div style={{ position: 'absolute', bottom: -6, right: 8, zIndex: 2 }}><BoyPeek /></div>
          </div>

          <div className="intro-text" style={{ flex: '1 1 320px' }}>
            <h1>{origami.name}</h1>
            <p className="intro-lead">{origami.description}</p>
            <div className="intro-meta">
              <span className={`intro-chip ${diffClass}`}>Difficulty: <b style={{ textTransform: 'capitalize' }}>{origami.difficulty}</b></span>
              <span className="intro-chip">{origami.number_of_steps} steps</span>
              <span className="intro-chip">~{origami.estimated_minutes} min</span>
            </div>
          </div>
        </div>

        <div className="intro-steps-strip">
          <h3>What you'll do, step by step</h3>
          <div className="intro-steps-dots">
            {Array.from({ length: origami.number_of_steps }).map((_, i) => (
              <Fragment key={i}>
                {i > 0 && <span className="intro-step-line" />}
                <span className="intro-step-dot">{i + 1}</span>
              </Fragment>
            ))}
          </div>
        </div>

        {error && <p style={{ color: 'var(--coral-deep)', fontSize: 13.5, marginTop: 20 }}>{error}</p>}

        {/* single CTA, at the bottom */}
        <div style={{ marginTop: 40, textAlign: 'center' }}>
          <button className="np-btn-primary" onClick={handleStart} disabled={starting}>
            {starting ? 'Starting…' : 'Start learning →'}
          </button>
        </div>
      </div>
    </div>
  )
}
