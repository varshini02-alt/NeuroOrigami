import { useEffect, useState } from 'react'
import { origamiService } from '../services/api.js'

const EMPTY_ORIGAMI_FORM = {
  name: '', difficulty: 'easy', description: '', number_of_steps: 6,
  estimated_minutes: 10, status: 'draft',
}

const EMPTY_STEP_FORM = {
  step_number: 1, title: '', description: '', video_path: '', image_path: '', audio_en: '',
}

export default function OrigamiManagement() {
  const [origamis, setOrigamis] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedOrigami, setSelectedOrigami] = useState(null) // null = list view

  const [showOrigamiForm, setShowOrigamiForm] = useState(false)
  const [editingOrigami, setEditingOrigami] = useState(null) // origami object being edited, or null for "new"
  const [origamiForm, setOrigamiForm] = useState(EMPTY_ORIGAMI_FORM)

  function loadOrigamis() {
    setLoading(true)
    origamiService.listAllForAdmin()
      .then((res) => setOrigamis(res.data))
      .catch(() => setError("Couldn't load origami list. Are you logged in as admin?"))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadOrigamis() }, [])

  function openNewOrigamiForm() {
    setEditingOrigami(null)
    setOrigamiForm(EMPTY_ORIGAMI_FORM)
    setShowOrigamiForm(true)
  }

  function openEditOrigamiForm(o) {
    setEditingOrigami(o)
    setOrigamiForm({
      name: o.name, difficulty: o.difficulty, description: o.description,
      number_of_steps: o.number_of_steps, estimated_minutes: o.estimated_minutes, status: o.status,
    })
    setShowOrigamiForm(true)
  }

  async function saveOrigami(e) {
    e.preventDefault()
    setError('')
    try {
      if (editingOrigami) {
        await origamiService.update(editingOrigami.id, origamiForm)
      } else {
        await origamiService.create(origamiForm)
      }
      setShowOrigamiForm(false)
      loadOrigamis()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save origami.')
    }
  }

  async function deleteOrigami(o) {
    if (!window.confirm(`Delete "${o.name}" and all its steps? This can't be undone.`)) return
    try {
      await origamiService.remove(o.id)
      loadOrigamis()
    } catch {
      setError('Could not delete origami.')
    }
  }

  if (selectedOrigami) {
    return (
      <StepManagement
        origami={selectedOrigami}
        onBack={() => setSelectedOrigami(null)}
      />
    )
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <p style={{ color: 'var(--ink-soft)', fontSize: 13.5, margin: 0 }}>
          Manage origami content and difficulty. Click an origami to manage its steps.
        </p>
        <button className="btn-primary" onClick={openNewOrigamiForm}>+ Add origami</button>
      </div>

      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}
      {loading && <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>}

      {showOrigamiForm && (
        <OrigamiForm
          form={origamiForm}
          setForm={setOrigamiForm}
          isEditing={!!editingOrigami}
          onSubmit={saveOrigami}
          onCancel={() => setShowOrigamiForm(false)}
        />
      )}

      {!loading && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: 'var(--paper)', textAlign: 'left' }}>
                <Th>Name</Th><Th>Difficulty</Th><Th>Steps</Th><Th>Status</Th><Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {origamis.map((o) => (
                <tr key={o.id} style={{ borderTop: '1px solid var(--crease)' }}>
                  <Td>
                    <span style={{ cursor: 'pointer', fontWeight: 500 }} onClick={() => setSelectedOrigami(o)}>
                      {o.name}
                    </span>
                  </Td>
                  <Td style={{ textTransform: 'capitalize' }}>{o.difficulty}</Td>
                  <Td>{o.number_of_steps}</Td>
                  <Td>
                    <span style={{
                      fontSize: 11.5, padding: '3px 9px', borderRadius: 12,
                      background: o.status === 'published' ? '#EAF2E9' : '#FBF6E4',
                      color: o.status === 'published' ? 'var(--sage-deep)' : '#8A6D1F',
                    }}>
                      {o.status}
                    </span>
                  </Td>
                  <Td>
                    <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5, marginRight: 8 }}
                      onClick={() => openEditOrigamiForm(o)}>Edit</button>
                    <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5, color: 'var(--coral-deep)' }}
                      onClick={() => deleteOrigami(o)}>Delete</button>
                  </Td>
                </tr>
              ))}
              {origamis.length === 0 && (
                <tr><Td colSpan={5} style={{ color: 'var(--ink-soft)', textAlign: 'center', padding: 24 }}>
                  No origami yet. Click "Add origami" to create one.
                </Td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function OrigamiForm({ form, setForm, isEditing, onSubmit, onCancel }) {
  function update(field, value) { setForm((f) => ({ ...f, [field]: value })) }

  return (
    <form onSubmit={onSubmit} className="card" style={{ marginBottom: 20 }}>
      <h3 style={{ fontSize: 15, marginBottom: 16 }}>{isEditing ? 'Edit origami' : 'New origami'}</h3>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 14 }}>
        <div>
          <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Name</label>
          <input className="input-field" style={{ marginTop: 4 }} value={form.name}
            onChange={(e) => update('name', e.target.value)} required />
        </div>
        <div>
          <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Difficulty</label>
          <select className="input-field" style={{ marginTop: 4 }} value={form.difficulty}
            onChange={(e) => update('difficulty', e.target.value)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>
      </div>

      <div style={{ marginBottom: 14 }}>
        <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Description</label>
        <textarea className="input-field" style={{ marginTop: 4, minHeight: 70 }} value={form.description}
          onChange={(e) => update('description', e.target.value)} required />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 18 }}>
        <div>
          <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Number of steps</label>
          <input className="input-field" style={{ marginTop: 4 }} type="number" min="1" value={form.number_of_steps}
            onChange={(e) => update('number_of_steps', parseInt(e.target.value) || 1)} required />
        </div>
        <div>
          <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Estimated minutes</label>
          <input className="input-field" style={{ marginTop: 4 }} type="number" min="1" value={form.estimated_minutes}
            onChange={(e) => update('estimated_minutes', parseInt(e.target.value) || 1)} />
        </div>
        <div>
          <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Status</label>
          <select className="input-field" style={{ marginTop: 4 }} value={form.status}
            onChange={(e) => update('status', e.target.value)}>
            <option value="draft">Draft (hidden from students)</option>
            <option value="published">Published (visible to students)</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10 }}>
        <button type="submit" className="btn-primary">{isEditing ? 'Save changes' : 'Create origami'}</button>
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

function StepManagement({ origami, onBack }) {
  const [steps, setSteps] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showStepForm, setShowStepForm] = useState(false)
  const [editingStep, setEditingStep] = useState(null)
  const [stepForm, setStepForm] = useState({ ...EMPTY_STEP_FORM, step_number: 1 })

  function loadSteps() {
    setLoading(true)
    origamiService.getSteps(origami.id)
      .then((res) => setSteps(res.data))
      .catch(() => setError('Could not load steps.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadSteps() }, [origami.id])

  function openNewStepForm() {
    setEditingStep(null)
    setStepForm({ ...EMPTY_STEP_FORM, step_number: steps.length + 1 })
    setShowStepForm(true)
  }

  function openEditStepForm(s) {
    setEditingStep(s)
    setStepForm({
      step_number: s.step_number, title: s.title, description: s.description,
      video_path: s.video_path || '', image_path: s.image_path || '', audio_en: s.audio_en || '',
    })
    setShowStepForm(true)
  }

  async function saveStep(e) {
    e.preventDefault()
    setError('')
    try {
      if (editingStep) {
        await origamiService.updateStep(editingStep.id, stepForm)
      } else {
        await origamiService.createStep(origami.id, stepForm)
      }
      setShowStepForm(false)
      loadSteps()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not save step.')
    }
  }

  async function deleteStep(s) {
    if (!window.confirm(`Delete step ${s.step_number} ("${s.title}")?`)) return
    try {
      await origamiService.removeStep(s.id)
      loadSteps()
    } catch {
      setError('Could not delete step.')
    }
  }

  return (
    <div>
      <button className="btn-secondary" style={{ marginBottom: 16 }} onClick={onBack}>&larr; Back to origami list</button>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ fontSize: 17 }}>{origami.name} — steps</h3>
        <button className="btn-primary" onClick={openNewStepForm}>+ Add step</button>
      </div>

      {error && <p className="error-text" style={{ marginBottom: 16 }}>{error}</p>}
      {loading && <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>}

      {showStepForm && (
        <form onSubmit={saveStep} className="card" style={{ marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, marginBottom: 16 }}>{editingStep ? `Edit step ${editingStep.step_number}` : 'New step'}</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 14, marginBottom: 14 }}>
            <div>
              <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Step #</label>
              <input className="input-field" style={{ marginTop: 4 }} type="number" min="1" value={stepForm.step_number}
                onChange={(e) => setStepForm((f) => ({ ...f, step_number: parseInt(e.target.value) || 1 }))} required />
            </div>
            <div>
              <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Title</label>
              <input className="input-field" style={{ marginTop: 4 }} value={stepForm.title}
                onChange={(e) => setStepForm((f) => ({ ...f, title: e.target.value }))} required />
            </div>
          </div>
          <div style={{ marginBottom: 14 }}>
            <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Description / instruction text</label>
            <textarea className="input-field" style={{ marginTop: 4, minHeight: 70 }} value={stepForm.description}
              onChange={(e) => setStepForm((f) => ({ ...f, description: e.target.value }))} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 14, marginBottom: 18 }}>
            <div>
              <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Video path</label>
              <input className="input-field" style={{ marginTop: 4 }} placeholder="/media/origami/boat/step1.mp4"
                value={stepForm.video_path} onChange={(e) => setStepForm((f) => ({ ...f, video_path: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Image path</label>
              <input className="input-field" style={{ marginTop: 4 }} placeholder="/media/origami/boat/step1.jpg"
                value={stepForm.image_path} onChange={(e) => setStepForm((f) => ({ ...f, image_path: e.target.value }))} />
            </div>
            <div>
              <label style={{ fontSize: 12.5, color: 'var(--ink-soft)' }}>Audio path (English)</label>
              <input className="input-field" style={{ marginTop: 4 }} placeholder="/media/audio/en/boat_step1.mp3"
                value={stepForm.audio_en} onChange={(e) => setStepForm((f) => ({ ...f, audio_en: e.target.value }))} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button type="submit" className="btn-primary">{editingStep ? 'Save changes' : 'Create step'}</button>
            <button type="button" className="btn-secondary" onClick={() => setShowStepForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {!loading && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {steps.sort((a, b) => a.step_number - b.step_number).map((s) => (
            <div key={s.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, marginBottom: 4 }}>Step {s.step_number}: {s.title}</div>
                <div style={{ color: 'var(--ink-soft)', fontSize: 13, marginBottom: 6 }}>{s.description}</div>
                <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                  {s.video_path ? '✓ video' : '— no video'} · {s.image_path ? '✓ image' : '— no image'} · {s.audio_en ? '✓ audio' : '— no audio'}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5 }} onClick={() => openEditStepForm(s)}>Edit</button>
                <button className="btn-secondary" style={{ padding: '6px 12px', fontSize: 12.5, color: 'var(--coral-deep)' }} onClick={() => deleteStep(s)}>Delete</button>
              </div>
            </div>
          ))}
          {steps.length === 0 && (
            <p style={{ color: 'var(--ink-soft)', textAlign: 'center', padding: 24 }}>
              No steps yet. Click "Add step" to create the first one.
            </p>
          )}
        </div>
      )}
    </div>
  )
}

function Th({ children }) {
  return <th style={{ padding: '10px 16px', fontSize: 12, color: 'var(--ink-soft)', fontWeight: 500 }}>{children}</th>
}
function Td({ children, ...props }) {
  return <td style={{ padding: '10px 16px' }} {...props}>{children}</td>
}