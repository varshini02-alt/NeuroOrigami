import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import '../styles/home.css'

// Inline scroll-reveal hook -- lives in this file so there's no separate import to
// resolve. Fades/slides an element in when it scrolls into view; if the user prefers
// reduced motion, it just shows immediately (accessibility).
function useScrollReveal(options = { threshold: 0.15 }) {
  const ref = useRef(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setIsVisible(true)
      return
    }
    const node = ref.current
    if (!node) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
          observer.unobserve(entry.target)
        }
      },
      options
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return [ref, isVisible]
}

export default function Home() {
  const navigate = useNavigate()
  const [heroRef, heroVisible] = useScrollReveal()
  const [trioRef, trioVisible] = useScrollReveal()
  const [galleryRef, galleryVisible] = useScrollReveal()

  return (
    <div className="home-page">
      <header>
        <div className="home-wrap home-nav">
          <div className="home-logo">
            <svg width="34" height="34" viewBox="0 0 40 40" fill="none">
              <polygon points="20,3 34,20 20,37 6,20" fill="var(--indigo)" />
              <polygon points="20,3 20,37 6,20" fill="var(--indigo-deep)" />
            </svg>
            <div>
              <div className="home-logo-text">Neuro<b>Origami</b></div>
              <div className="home-logo-sub">AI Learning Assistant</div>
            </div>
          </div>
          <div className="home-nav-right">
            <a href="/admin/login">Admin login</a>
          </div>
        </div>
      </header>

      <div className="home-wrap"><div className="home-crease" /></div>

      <section className="home-hero">
        <div className="home-wrap home-hero-text">
          <span className="home-eyebrow">Built for every kind of learner</span>
          <h1>Learn origami,<br />learn with confidence.</h1>
          <p className="lede">
            NeuroOrigami watches how you fold — your hands, your pace, your focus —
            and adjusts the lesson in real time so no one gets left on a step that
            isn't working for them.
          </p>
          <div className="home-cta-row">
            <span className="home-script">small folds, big steps</span>
          </div>

          <div className={`home-stage reveal ${heroVisible ? 'is-visible' : ''}`} ref={heroRef}>
            <div className="home-float-note n1">Nice fold! ✓</div>
            <div className="home-float-note n2">Take your time 🌱</div>
            <GirlWithOrigamiIllustration />
          </div>

          <div className="home-trust-row">
            <div><span className="home-trust-num">4</span><span className="home-trust-label">guided origami sets</span></div>
            <div><span className="home-trust-num">3</span><span className="home-trust-label">live AI models per session</span></div>
            <div><span className="home-trust-num">1:1</span><span className="home-trust-label">paced to each learner</span></div>
          </div>
        </div>
      </section>

      <div className="home-wrap"><div className="home-crease" /></div>

      <section className="home-trio-section">
        <div className="home-wrap">
          <div className={`home-trio-stage reveal ${trioVisible ? 'is-visible' : ''}`} ref={trioRef}>
            <svg className="home-trio-a" width="70" height="70" viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F0997B" /><polygon points="28,46 40,28 28,26 16,28" fill="#D85A30" /></svg>
            <svg className="home-trio-b" width="94" height="94" viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#85B7EB" /><polygon points="12,38 28,26 44,38" fill="#378ADD" /></svg>
            <svg className="home-trio-c" width="70" height="70" viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#ED93B1" /><polygon points="28,8 28,48 12,28" fill="#D4537E" /></svg>
          </div>
          <div className="home-trio-caption">Every fold starts the same way — small, and a little uncertain.</div>
          <div className="home-trio-sub">Tulip, Boat, Butterfly, and Frog are ready whenever you are.</div>
        </div>
      </section>

      <div className="home-wrap"><div className="home-crease" /></div>

      <section className="home-section">
        <div className="home-wrap">
          <div className="home-section-head">
            <span className="home-kicker">How it works</span>
            <h2>Three things happen at once, every time you fold.</h2>
            <p>A camera watches the paper and your hands while gentle checks run in the background — nothing about the process asks you to slow down or perform for it.</p>
          </div>
          <div className="home-steps-row">
            <div className="home-step-card">
              <div className="home-step-num">1</div>
              <h3>Watch the fold</h3>
              <p>The instructional video shows the current step while your camera checks your hand position against it, silently, in the background.</p>
            </div>
            <div className="home-step-card">
              <div className="home-step-num">2</div>
              <h3>Read the room</h3>
              <p>A separate check reads engagement and focus, so the lesson knows when to ease up before frustration builds.</p>
            </div>
            <div className="home-step-card">
              <div className="home-step-num">3</div>
              <h3>Adjust, not just react</h3>
              <p>If a step is hard, it repeats or slows down automatically. If it's going well, the lesson keeps its pace — no unnecessary interruptions.</p>
            </div>
          </div>
        </div>
      </section>

      <div className="home-wrap"><div className="home-crease" /></div>

      <section className="home-section">
        <div className="home-wrap">
          <div className="home-section-head">
            <span className="home-kicker">Designed for the way you learn</span>
            <h2>Every feature exists to remove a barrier, not add a bell.</h2>
          </div>
          <div className="home-value-grid">
            <div className="home-value-card">
              <div className="home-value-icon indigo">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 3v3M12 18v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M3 12h3M18 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /><circle cx="12" cy="12" r="4" /></svg>
              </div>
              <div>
                <h3>Real-time AI feedback</h3>
                <p>Fold accuracy, hand alignment, and engagement are checked continuously, so corrections come while they're still useful.</p>
              </div>
            </div>
            <div className="home-value-card">
              <div className="home-value-icon coral">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M12 21c-4-2.4-8-6-8-10.5A5.5 5.5 0 0112 6a5.5 5.5 0 018 4.5C20 15 16 18.6 12 21z" /></svg>
              </div>
              <div>
                <h3>Built for neurodivergent learners</h3>
                <p>No timers counting down, no sudden sounds, no penalty for repeating a step. The pace bends to the learner.</p>
              </div>
            </div>
            <div className="home-value-card">
              <div className="home-value-icon sage">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="9" /><path d="M8 12h8M12 8v8" /></svg>
              </div>
              <div>
                <h3>Calm, uncluttered screens</h3>
                <p>One clear task per page, always — no crowded dashboards or competing instructions.</p>
              </div>
            </div>
            <div className="home-value-card">
              <div className="home-value-icon ink">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M4 19V5M4 19h16M8 15l3-4 3 3 4-6" /></svg>
              </div>
              <div>
                <h3>A report that means something</h3>
                <p>Every session ends with accuracy, mistakes, attempts, and progress laid out plainly.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="home-wrap"><div className="home-crease" /></div>

      <section className="home-section">
        <div className="home-wrap">
          <div className="home-section-head">
            <span className="home-kicker">Start with something small</span>
            <h2>Four folds to begin with.</h2>
          </div>
          <div className={`home-fold-grid reveal ${galleryVisible ? 'is-visible' : ''}`} ref={galleryRef}>
            <div className="home-fold-card">
              <svg viewBox="0 0 56 56"><polygon points="8,38 28,20 48,38" fill="#85B7EB" /><polygon points="12,38 28,26 44,38" fill="#378ADD" /></svg>
              <h4>Boat</h4><p>Easy · 8 steps</p>
            </div>
            <div className="home-fold-card">
              <svg viewBox="0 0 56 56"><polygon points="28,10 40,28 28,30 16,28" fill="#F0997B" /><polygon points="28,46 40,28 28,26 16,28" fill="#D85A30" /></svg>
              <h4>Tulip</h4><p>Easy · 6 steps</p>
            </div>
            <div className="home-fold-card">
              <svg viewBox="0 0 56 56"><polygon points="28,8 44,28 28,48 12,28" fill="#ED93B1" /><polygon points="28,8 28,48 12,28" fill="#D4537E" /></svg>
              <h4>Butterfly</h4><p>Hard · 10 steps</p>
            </div>
            <div className="home-fold-card">
              <svg viewBox="0 0 56 56"><polygon points="10,36 28,16 46,36" fill="#97C459" /><polygon points="16,36 28,44 40,36" fill="#639922" /></svg>
              <h4>Frog</h4><p>Medium · 10 steps</p>
            </div>
          </div>
        </div>
      </section>

      <section className="home-section" style={{ paddingTop: 0 }}>
        <div className="home-wrap">
          <div className="home-closer">
            <div>
              <h2>Your first fold is one click away.</h2>
              <p>Register in a minute and try a guided step — see how the feedback feels before you commit to a full session.</p>
            </div>
            <button className="home-btn-white" onClick={() => navigate('/login')}>Start learning →</button>
          </div>
        </div>
      </section>

      <footer className="home-footer">
        <div className="home-wrap">NeuroOrigami — learning with confidence, growing with joy.</div>
      </footer>
    </div>
  )
}

function GirlWithOrigamiIllustration() {
  return (
    <svg viewBox="0 0 300 320" fill="none">
      {/* floating origami around her */}
      <polygon points="38,250 60,232 82,250" fill="#B5D4F4" opacity="0.9" />
      <polygon points="45,250 60,238 75,250" fill="#7EB0E0" opacity="0.9" />
      <polygon points="235,90 255,72 267,90 255,106" fill="#F4C0D1" opacity="0.9" />
      <polygon points="255,72 267,90 255,106" fill="#E38DA8" opacity="0.9" />
      <polygon points="215,235 232,215 244,235 232,255" fill="#F5C4B3" opacity="0.9" />
      <polygon points="232,215 244,235 232,255" fill="#EE9A73" opacity="0.9" />

      {/* sparkles */}
      <path d="M55 70 L58 78 L66 81 L58 84 L55 92 L52 84 L44 81 L52 78 Z" fill="#D9C9F5" opacity="0.85" />
      <path d="M255 190 L257 196 L263 198 L257 200 L255 206 L253 200 L247 198 L253 196 Z" fill="#C8E3C0" opacity="0.85" />
      <circle cx="70" cy="140" r="3" fill="#E88C7D" opacity="0.7" />
      <circle cx="245" cy="150" r="3.5" fill="#7FA987" opacity="0.7" />

      {/* pigtail hair back */}
      <ellipse cx="108" cy="172" rx="15" ry="24" fill="#4A3B32" />
      <ellipse cx="192" cy="172" rx="15" ry="24" fill="#4A3B32" />
      <circle cx="108" cy="150" r="6" fill="#E88C7D" />
      <circle cx="192" cy="150" r="6" fill="#E88C7D" />

      {/* hair back cap */}
      <circle cx="150" cy="148" r="46" fill="#4A3B32" />

      {/* dress */}
      <polygon points="112,196 188,196 208,286 92,286" fill="#E88C7D" />
      <polygon points="128,196 172,196 182,220 118,220" fill="#F2AB9C" />

      {/* arms holding the crane */}
      <path d="M118 210 Q95 230 118 252" stroke="#F0C4A0" strokeWidth="14" strokeLinecap="round" fill="none" />
      <path d="M182 210 Q205 230 182 252" stroke="#F0C4A0" strokeWidth="14" strokeLinecap="round" fill="none" />

      {/* face */}
      <circle cx="150" cy="156" r="37" fill="#F0C4A0" />

      {/* bangs */}
      <path d="M116 146 Q150 116 184 146 L184 158 Q150 132 116 158 Z" fill="#4A3B32" />

      {/* cheeks */}
      <circle cx="127" cy="168" r="7" fill="#E88C7D" opacity="0.45" />
      <circle cx="173" cy="168" r="7" fill="#E88C7D" opacity="0.45" />

      {/* eyes */}
      <circle cx="136" cy="156" r="4" fill="#2B2A4A" />
      <circle cx="164" cy="156" r="4" fill="#2B2A4A" />

      {/* smile */}
      <path d="M136 172 Q150 184 164 172" stroke="#2B2A4A" strokeWidth="3.2" strokeLinecap="round" fill="none" />

      {/* small crane in her hands */}
      <g transform="translate(150,238) scale(0.42)">
        <polygon points="0,-40 46,10 0,60 -46,10" fill="#EEEDFE" />
        <polygon points="0,-40 0,60 -46,10" fill="#CECBF6" />
        <polygon points="0,-40 32,0 0,10" fill="#7F77DD" />
        <polygon points="0,-40 -32,0 0,10" fill="#534AB7" />
      </g>
    </svg>
  )
}
