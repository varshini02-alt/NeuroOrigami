import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { sessionService, origamiService, wsUrl, backendUrl } from '../services/api.js'
import { humanizeLabel } from '../utils/format.js'
import { speak, stopSpeaking, isSpeechSupported } from '../utils/speech.js'

// Confidence below this is treated as "the model isn't sure" -- we don't act on such
// predictions (no auto-advance, no wrong-fold warning), which cuts down on shaky/false
// reactions when the webcam view differs from the training footage.
const MIN_CONFIDENCE = 0.80

// Camera setup gate: per project spec, we check camera access before starting the session.
function CameraSetupCheck({ onReady }) {
  const videoRef = useRef(null)
  const [status, setStatus] = useState('requesting')

  useEffect(() => {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then((stream) => {
        if (videoRef.current) videoRef.current.srcObject = stream
        setStatus('ready')
      })
      .catch(() => setStatus('denied'))
  }, [])

  return (
    <div className="card" style={{ maxWidth: 480, margin: '60px auto', textAlign: 'center' }}>
      <h3 style={{ marginBottom: 12 }}>Camera setup</h3>
      {status === 'requesting' && <p style={{ color: 'var(--ink-soft)' }}>Requesting camera access…</p>}
      {status === 'denied' && (
        <p className="error-text">
          Camera permission was denied. Please allow camera access in your browser
          settings, then reload this page.
        </p>
      )}
      {status === 'ready' && (
        <>
          <video ref={videoRef} autoPlay muted playsInline style={{ width: '100%', borderRadius: 10, marginBottom: 16 }} />
          <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginBottom: 16 }}>
            Please make sure your face, hands, and the paper are visible before starting.
          </p>
          <button className="btn-primary" onClick={() => onReady(videoRef.current.srcObject)}>
            I'm ready — start session
          </button>
        </>
      )}
    </div>
  )
}

function resolveMediaUrl(path) {
  if (!path) return null
  if (path.startsWith('http://') || path.startsWith('https://')) return path
  return `${backendUrl()}${path}`
}

export default function LearningSession() {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const [stream, setStream] = useState(null)
  const [currentStep, setCurrentStep] = useState(1)
  const [totalSteps, setTotalSteps] = useState(null)
  const [steps, setSteps] = useState([])
  const [stepsError, setStepsError] = useState('')
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0)
  const [aiState, setAiState] = useState({
    handDetected: false, handAlignment: 'not_detected', fold: null, engagement: null,
  })
  const [feedback, setFeedback] = useState('Get your hands and paper into position, then follow the video.')
  const [retrying, setRetrying] = useState(false)
  const [advancing, setAdvancing] = useState(false)
  const [audioMuted, setAudioMuted] = useState(false)
  const [audioVolume, setAudioVolume] = useState(1)

  const webcamVideoRef = useRef(null)
  const canvasRef = useRef(null)
  const wsRef = useRef(null)
  const instructionalVideoRef = useRef(null)
  const audioRef = useRef(null)

  useEffect(() => {
    sessionService.get(sessionId)
      .then((res) => {
        setTotalSteps(res.data.total_steps)
        return origamiService.getSteps(res.data.origami_id)
      })
      .then((res) => setSteps(res.data))
      .catch(() => setStepsError("Couldn't load this origami's step content."))
  }, [sessionId])

  const currentStepData = steps.find((s) => s.step_number === currentStep)

  function replayVideo() {
    const v = instructionalVideoRef.current
    if (!v) return
    v.currentTime = currentStepData?.video_start ?? 0
    v.play().catch(() => {})
  }

  // AUTO-PLAY video when the step changes -- but only once the session has actually
  // started (stream exists). Before that we're on the camera-setup screen.
  useEffect(() => {
    if (!stream) return
    const v = instructionalVideoRef.current
    if (!v) return
    v.currentTime = currentStepData?.video_start ?? 0
    v.play().catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, currentStep, currentStepData?.id, currentStepData?.video_path])

  useEffect(() => {
    const v = instructionalVideoRef.current
    if (!v || !currentStepData || currentStepData.video_end == null) return
    function onTimeUpdate() {
      if (v.currentTime >= currentStepData.video_end) v.pause()
    }
    v.addEventListener('timeupdate', onTimeUpdate)
    return () => v.removeEventListener('timeupdate', onTimeUpdate)
  }, [currentStepData?.id, currentStepData?.video_end])

  useEffect(() => {
    if (instructionalVideoRef.current) {
      instructionalVideoRef.current.playbackRate = playbackSpeed
    }
  }, [playbackSpeed, currentStepData?.id])

  useEffect(() => {
    if (!stream || !webcamVideoRef.current) return
    webcamVideoRef.current.srcObject = stream

    const ws = new WebSocket(wsUrl(sessionId))
    wsRef.current = ws

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      setAiState((prev) => ({
        handDetected: data.hand_detected ?? prev.handDetected,
        handAlignment: data.hand_alignment ?? prev.handAlignment,
        fold: data.fold ?? prev.fold,
        engagement: data.engagement ?? prev.engagement,
      }))
    }

    const interval = setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return
      const canvas = canvasRef.current
      const video = webcamVideoRef.current
      if (!canvas || !video || video.videoWidth === 0) return
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(video, 0, 0)
      const frameData = canvas.toDataURL('image/jpeg', 0.6)
      ws.send(JSON.stringify({ frame: frameData }))
    }, 500)

    return () => {
      clearInterval(interval)
      ws.close()
      stream.getTracks().forEach((t) => t.stop())
    }
  }, [stream, sessionId])

  // Plays this step's audio: a recorded file if set, else browser text-to-speech.
  function playStepAudio() {
    const effectiveVolume = audioMuted ? 0 : audioVolume
    const hasFile = !!currentStepData?.audio_en
    if (hasFile && audioRef.current) {
      audioRef.current.muted = audioMuted
      audioRef.current.volume = audioVolume
      audioRef.current.currentTime = 0
      if (!audioMuted) audioRef.current.play().catch(() => {})
    } else if (currentStepData?.description) {
      speak(currentStepData.description, { lang: 'en', rate: playbackSpeed, volume: effectiveVolume })
    }
  }

  function replayAudio() { playStepAudio() }

  // AUTO-SPEAK each step's instruction exactly ONCE, and only after the session has
  // started. A ref tracks which step number we've already spoken, so re-renders or step
  // data reloading don't cause the audio to repeat. After the one auto-play, audio stays
  // silent until the user presses "Replay audio" or a wrong-fold replay re-triggers it.
  const spokenForStepRef = useRef(null)
  useEffect(() => {
    if (!stream || !currentStepData) return
    if (spokenForStepRef.current === currentStep) return // already spoke this step
    spokenForStepRef.current = currentStep
    stopSpeaking()
    const t = setTimeout(() => playStepAudio(), 400)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stream, currentStep, currentStepData?.id])

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = audioMuted
      audioRef.current.volume = audioVolume
    }
    if (audioMuted) stopSpeaking()
  }, [audioMuted, audioVolume])

  async function handleManualNext() {
    try {
      const result = await sessionService.submitStepResult(sessionId, {
        step_number: currentStep,
        expected_step: currentStep,
        detected_step: aiState.fold?.predicted_class ? currentStep : null,
        confidence: aiState.fold?.confidence ?? null,
        hand_alignment: aiState.handAlignment,
        emotion: aiState.engagement?.emotion ?? null,
        engagement_status: aiState.engagement?.engagement_state ?? null,
        result: 'correct',
      })
      setFeedback(result.data.message)
      setPlaybackSpeed(result.data.playback_speed)
      if (currentStep >= (totalSteps || currentStep)) {
        await sessionService.complete(sessionId)
        navigate(`/session/${sessionId}/report`)
      } else {
        setCurrentStep((s) => s + 1)
      }
    } catch (err) {
      setFeedback("Couldn't reach the server. Check your connection and try again.")
    }
  }

  function handlePrevious() {
    setCurrentStep((s) => Math.max(1, s - 1))
  }

  async function handleRepeat() {
    replayVideo()
    replayAudio()
    setRetrying(true)
    setTimeout(() => setRetrying(false), 2500)
    try {
      const result = await sessionService.submitStepResult(sessionId, {
        step_number: currentStep,
        expected_step: currentStep,
        detected_step: null,
        confidence: null,
        hand_alignment: aiState.handAlignment,
        engagement_status: aiState.engagement?.engagement_state ?? null,
        result: 'incorrect',
      })
      setFeedback(result.data.message)
      setPlaybackSpeed(result.data.playback_speed)
    } catch {
      setFeedback("Couldn't reach the server.")
    }
  }

  function detectedStepNumber(predictedClass) {
    if (!predictedClass) return null
    const m = String(predictedClass).match(/step_?(\d+)/i)
    return m ? parseInt(m[1], 10) : null
  }

  // Automatic response to fold predictions. Only acts on CONFIDENT predictions
  // (>= MIN_CONFIDENCE) so low-confidence guesses don't cause false warnings/advances.
  const lastAutoActionRef = useRef(0)
  useEffect(() => {
    const fold = aiState.fold
    if (!fold || fold.status !== 'ok' || fold.confidence == null) return
    if (fold.confidence < MIN_CONFIDENCE) return // ignore unsure predictions

    const detected = detectedStepNumber(fold.predicted_class)
    if (detected == null) return

    const now = Date.now()
    if (now - lastAutoActionRef.current < 6000) return

    if (detected !== currentStep) {
      lastAutoActionRef.current = now
      sessionService.submitStepResult(sessionId, {
        step_number: currentStep,
        expected_step: currentStep,
        detected_step: detected,
        confidence: fold.confidence,
        hand_alignment: aiState.handAlignment,
        engagement_status: aiState.engagement?.engagement_state ?? null,
        result: 'incorrect',
        mistake_type: `detected_step_${detected}`,
      }).then((res) => {
        setFeedback(res.data.message)
        setPlaybackSpeed(res.data.playback_speed)
        setRetrying(true)
        replayVideo()
        replayAudio()
        setTimeout(() => setRetrying(false), 4000)
      }).catch(() => {})
    } else {
      lastAutoActionRef.current = now
      sessionService.submitStepResult(sessionId, {
        step_number: currentStep,
        expected_step: currentStep,
        detected_step: detected,
        confidence: fold.confidence,
        hand_alignment: aiState.handAlignment,
        engagement_status: aiState.engagement?.engagement_state ?? null,
        result: 'correct',
      }).then((res) => {
        setFeedback(res.data.message || 'Great job! Moving to the next step.')
        setPlaybackSpeed(1.0)
        setAdvancing(true)
        stopSpeaking()
        setTimeout(async () => {
          setAdvancing(false)
          if (currentStep >= (totalSteps || currentStep)) {
            try { await sessionService.complete(sessionId) } catch {}
            navigate(`/session/${sessionId}/report`)
          } else {
            setCurrentStep((s) => s + 1)
          }
        }, 2200)
      }).catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiState.fold])

  if (!stream) return <CameraSetupCheck onReady={setStream} />

  const videoUrl = resolveMediaUrl(currentStepData?.video_path)
  const audioUrl = resolveMediaUrl(currentStepData?.audio_en)

  // Fold status display: always show the detected step + confidence so it's informative
  // during use, with wording that reflects how sure the model is.
  const foldDisplay = (() => {
    const f = aiState.fold
    if (!f) return { text: 'Waiting for camera…', color: 'var(--ink-soft)' }
    if (f.status === 'model_not_trained') return { text: 'Model not trained', color: 'var(--ink-soft)' }
    if (f.status === 'not_trained_for_origami') return { text: 'Not trained for this origami', color: 'var(--ink-soft)' }

    const detected = detectedStepNumber(f.predicted_class)
    const pct = f.confidence != null ? `${(f.confidence * 100).toFixed(0)}%` : '—'
    const isConfident = f.confidence != null && f.confidence >= MIN_CONFIDENCE

    if (detected === currentStep) {
      return {
        text: isConfident ? `✓ Correct — Step ${detected} (${pct})` : `Looks like Step ${detected} (${pct})`,
        color: isConfident ? 'var(--sage-deep)' : 'var(--ink)',
      }
    }
    return {
      text: isConfident ? `Detected Step ${detected} (${pct})` : `Maybe Step ${detected} (${pct})`,
      color: isConfident ? 'var(--coral-deep)' : 'var(--ink-soft)',
    }
  })()

  return (
    <div className="page-shell">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h2>Step {currentStep} of {totalSteps || '…'}</h2>
          {currentStepData && <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, marginTop: 4 }}>{currentStepData.title}</p>}
        </div>
        <button className="btn-secondary" onClick={() => { stopSpeaking(); navigate('/dashboard') }}>Exit session</button>
      </div>

      {stepsError && <p className="error-text" style={{ marginBottom: 16 }}>{stepsError}</p>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Instructional video</h3>

          {videoUrl ? (
            <>
              <video
                ref={instructionalVideoRef}
                key={videoUrl}
                src={videoUrl}
                controls
                autoPlay
                style={{ width: '100%', borderRadius: 10, background: '#000' }}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Speed:</span>
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((sp) => (
                  <button key={sp} onClick={() => setPlaybackSpeed(sp)}
                    style={{
                      padding: '5px 11px', borderRadius: 7, fontSize: 12.5, cursor: 'pointer',
                      border: '1px solid var(--crease)',
                      background: playbackSpeed === sp ? 'var(--indigo)' : '#fff',
                      color: playbackSpeed === sp ? '#fff' : 'var(--ink)',
                      fontWeight: playbackSpeed === sp ? 500 : 400,
                    }}>
                    {sp}x
                  </button>
                ))}
                <button onClick={replayVideo}
                  style={{ padding: '5px 11px', borderRadius: 7, fontSize: 12.5, cursor: 'pointer', border: '1px solid var(--crease)', background: '#fff', color: 'var(--indigo-deep)', marginLeft: 'auto' }}>
                  ↻ Replay video
                </button>
              </div>
            </>
          ) : (
            <div style={{ background: 'var(--paper-2)', borderRadius: 10, aspectRatio: '4/3', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-soft)', fontSize: 13.5, textAlign: 'center', padding: 16 }}>
              No video added for this step yet.<br />(add a video_path via the admin panel)
            </div>
          )}

          <p style={{ fontSize: 13.5, color: 'var(--ink-soft)', marginTop: 12 }}>
            {currentStepData?.description || 'No step description added yet.'}
          </p>

          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--crease)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 13, fontWeight: 500 }}>Audio instruction (English)</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <button onClick={() => setAudioMuted((m) => !m)} title={audioMuted ? 'Unmute' : 'Mute'}
                  style={{ padding: '5px 10px', borderRadius: 7, fontSize: 13, cursor: 'pointer', border: '1px solid var(--crease)', background: audioMuted ? 'var(--coral)' : '#fff', color: audioMuted ? '#fff' : 'var(--ink)' }}>
                  {audioMuted ? '🔇' : '🔊'}
                </button>
                <input type="range" min="0" max="1" step="0.05" value={audioVolume}
                  onChange={(e) => { setAudioVolume(parseFloat(e.target.value)); if (parseFloat(e.target.value) > 0) setAudioMuted(false) }}
                  style={{ width: 90 }} title="Volume" />
                <button className="btn-secondary" style={{ padding: '5px 12px', fontSize: 12.5 }} onClick={playStepAudio}>
                  ↻ Replay audio
                </button>
              </div>
            </div>
            {audioUrl ? (
              <audio ref={audioRef} key={audioUrl} src={audioUrl} controls style={{ width: '100%' }} />
            ) : isSpeechSupported() ? (
              <p style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>
                {audioMuted ? '🔇 Muted.' : '🔊 Spoken automatically.'} Use the controls above to mute or adjust volume, or replay the instruction.
              </p>
            ) : (
              <p style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Audio isn't supported in this browser.</p>
            )}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, marginBottom: 10 }}>Live camera</h3>
          <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', background: '#000' }}>
            <video ref={webcamVideoRef} autoPlay muted playsInline style={{ width: '100%', display: 'block' }} />
            <canvas ref={canvasRef} style={{ display: 'none' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, marginTop: 14, fontSize: 12.5 }}>
            <StatusChip label="Hands" value={aiState.handDetected ? humanizeLabel(aiState.handAlignment) : 'Not detected'} />
            <StatusChip label="Fold" value={foldDisplay.text} color={foldDisplay.color} />
            <StatusChip label="Engagement" value={aiState.engagement?.face_detected ? humanizeLabel(aiState.engagement.engagement_state) : 'No face detected'} />
          </div>
        </div>
      </div>

      {retrying && (
        <div style={{ background: '#F8D7D0', border: '2px solid var(--coral-deep)', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 26 }}>⚠️</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--coral-deep)' }}>That fold doesn't look right yet</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink)', marginTop: 2 }}>No worries — let's watch this step again together and give it another try.</div>
          </div>
        </div>
      )}

      {advancing && (
        <div style={{ background: '#E6F3E9', border: '2px solid var(--sage-deep)', borderRadius: 12, padding: '16px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 26 }}>✅</span>
          <div>
            <div style={{ fontSize: 16, fontWeight: 600, color: 'var(--sage-deep)' }}>Nicely folded!</div>
            <div style={{ fontSize: 13.5, color: 'var(--ink)', marginTop: 2 }}>
              {currentStep >= (totalSteps || currentStep) ? 'That was the last step — finishing up…' : 'Moving on to the next step…'}
            </div>
          </div>
        </div>
      )}

      <div className="card" style={{ marginBottom: 20 }}>
        <p style={{ fontSize: 14.5 }}>{feedback}</p>
        {playbackSpeed !== 1.0 && (
          <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginTop: 6 }}>Video speed: {playbackSpeed}x.</p>
        )}
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button className="btn-secondary" onClick={handlePrevious} disabled={currentStep <= 1}>&larr; Previous</button>
        <button className="btn-secondary" onClick={handleRepeat}>↻ Repeat step</button>
        <button className="btn-primary" onClick={handleManualNext} style={{ marginLeft: 'auto' }}>Next step &rarr;</button>
      </div>
    </div>
  )
}

function StatusChip({ label, value, color }) {
  return (
    <div style={{ background: 'var(--paper)', borderRadius: 8, padding: 10, textAlign: 'center' }}>
      <div style={{ color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontWeight: 500, color: color || 'var(--ink)' }}>{String(value)}</div>
    </div>
  )
}
