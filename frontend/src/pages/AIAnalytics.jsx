import { useEffect, useState } from 'react'
import { analyticsService } from '../services/api.js'

export default function AIAnalytics() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsService.ai()
      .then((res) => setData(res.data))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p style={{ color: 'var(--ink-soft)' }}>Loading…</p>

  if (!data || data.status === 'not_evaluated') {
    return (
      <div className="card">
        <h3 style={{ fontSize: 15, marginBottom: 8 }}>No evaluation results yet</h3>
        <p style={{ color: 'var(--ink-soft)', fontSize: 13.5 }}>
          {data?.message || 'Run ml/evaluation/evaluate_model.py against a trained model to see real metrics here.'}
        </p>
      </div>
    )
  }

  const metrics = data.metrics
  const report = metrics.classification_report || {}
  const labels = metrics.labels || []
  const confusionMatrix = metrics.confusion_matrix || []

  // Only keep real classes that actually had validation samples (support > 0). This
  // filters out any empty phantom classes so the charts show only meaningful data.
  const perClass = Object.entries(report)
    .filter(([key, v]) => !['accuracy', 'macro avg', 'weighted avg'].includes(key) && v.support > 0)
    .map(([name, v]) => ({
      name,
      precision: v.precision,
      recall: v.recall,
      f1: v['f1-score'],
      support: v.support,
    }))

  const overallAccuracy = report.accuracy

  // Recompute macro averages over ONLY the real classes (ignores empty phantom ones),
  // so these read correctly even if the metrics file still contains empty classes.
  const macro = perClass.length ? {
    precision: perClass.reduce((s, c) => s + c.precision, 0) / perClass.length,
    recall: perClass.reduce((s, c) => s + c.recall, 0) / perClass.length,
    f1: perClass.reduce((s, c) => s + c.f1, 0) / perClass.length,
  } : null

  // Short label like "boat_step_3" -> "Step 3" for chart axes.
  const shortLabel = (name) => {
    const m = String(name).match(/step_?(\d+)/i)
    return m ? `Step ${m[1]}` : name
  }

  // For the correct-vs-incorrect chart: from the confusion matrix, the diagonal is
  // correct predictions, the rest of each row is incorrect. Only for real classes.
  const realIndices = labels.map((l, i) => ({ l, i })).filter(({ l }) => {
    const r = report[l]
    return r && r.support > 0
  }).map(({ i }) => i)

  const correctIncorrect = realIndices.map((i) => {
    const row = confusionMatrix[i] || []
    const correct = row[i] || 0
    const total = row.reduce((s, v) => s + v, 0)
    return { name: shortLabel(labels[i]), correct, incorrect: total - correct }
  })

  return (
    <div>
      {/* stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14, marginBottom: 24 }}>
        <Stat label="Overall accuracy" value={overallAccuracy != null ? `${(overallAccuracy * 100).toFixed(1)}%` : '—'} accent="var(--indigo)" />
        <Stat label="Avg precision" value={macro ? `${(macro.precision * 100).toFixed(1)}%` : '—'} accent="var(--sage-deep)" />
        <Stat label="Avg recall" value={macro ? `${(macro.recall * 100).toFixed(1)}%` : '—'} accent="var(--coral-deep)" />
        <Stat label="Avg F1 score" value={macro ? `${(macro.f1 * 100).toFixed(1)}%` : '—'} accent="var(--ink)" />
      </div>

      {(metrics.num_test_images || metrics.num_validation_images) && (
        <p style={{ color: 'var(--ink-soft)', fontSize: 13, marginBottom: 24 }}>
          Evaluated on {metrics.num_test_images ?? metrics.num_validation_images} images
          {metrics.avg_inference_latency_ms != null && ` · avg inference latency ${metrics.avg_inference_latency_ms} ms/image`}
        </p>
      )}

      {/* Accuracy (recall) by step — bar chart */}
      <ChartCard title="Accuracy by step" subtitle="How reliably the model recognizes each fold step (recall).">
        <BarChart
          data={perClass.map((c) => ({ label: shortLabel(c.name), value: c.recall * 100 }))}
          color="#7F77DD"
          suffix="%"
          max={100}
        />
      </ChartCard>

      {/* Correct vs incorrect predictions per step — grouped bars */}
      <ChartCard title="Correct vs incorrect predictions" subtitle="Per step, from the validation set — how many frames were classified correctly.">
        <GroupedBarChart data={correctIncorrect} />
      </ChartCard>

      {/* Precision / Recall / F1 per class table */}
      <ChartCard title="Per-step precision, recall & F1" subtitle="Detailed breakdown for each fold step.">
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: 'var(--paper)', textAlign: 'left' }}>
                <Th>Step</Th><Th>Precision</Th><Th>Recall</Th><Th>F1</Th><Th>Samples</Th>
              </tr>
            </thead>
            <tbody>
              {perClass.map((c) => (
                <tr key={c.name} style={{ borderTop: '1px solid var(--crease)' }}>
                  <Td style={{ fontWeight: 500 }}>{shortLabel(c.name)}</Td>
                  <Td>{(c.precision * 100).toFixed(1)}%</Td>
                  <Td>{(c.recall * 100).toFixed(1)}%</Td>
                  <Td>{(c.f1 * 100).toFixed(1)}%</Td>
                  <Td>{c.support}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </ChartCard>

      {/* Confusion matrix heatmap */}
      {confusionMatrix.length > 0 && realIndices.length > 0 && (
        <ChartCard title="Confusion matrix" subtitle="Rows = actual step, columns = predicted step. The diagonal (green) is correct; off-diagonal (red) shows confusion.">
          <ConfusionHeatmap matrix={confusionMatrix} labels={labels} realIndices={realIndices} shortLabel={shortLabel} />
        </ChartCard>
      )}
    </div>
  )
}

/* ---------- small chart components (pure SVG/CSS, no library) ---------- */

function Stat({ label, value, accent }) {
  return (
    <div className="card" style={{ borderTop: `3px solid ${accent}` }}>
      <div style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 4 }}>{label}</div>
      <div style={{ fontFamily: 'Fraunces, serif', fontSize: 24 }}>{value}</div>
    </div>
  )
}

function ChartCard({ title, subtitle, children }) {
  return (
    <div className="card" style={{ marginBottom: 20 }}>
      <h3 style={{ fontSize: 15, marginBottom: 2 }}>{title}</h3>
      {subtitle && <p style={{ fontSize: 12.5, color: 'var(--ink-soft)', marginBottom: 16 }}>{subtitle}</p>}
      {children}
    </div>
  )
}

// Simple horizontal-value bar chart.
function BarChart({ data, color = '#7F77DD', suffix = '', max }) {
  const maxVal = max ?? Math.max(...data.map((d) => d.value), 1)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {data.map((d) => (
        <div key={d.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 64, fontSize: 12.5, color: 'var(--ink-soft)', flexShrink: 0 }}>{d.label}</div>
          <div style={{ flex: 1, background: 'var(--paper-2)', borderRadius: 6, height: 22, position: 'relative', overflow: 'hidden' }}>
            <div style={{ width: `${(d.value / maxVal) * 100}%`, height: '100%', background: color, borderRadius: 6, transition: 'width .4s' }} />
          </div>
          <div style={{ width: 52, fontSize: 12.5, fontWeight: 500, textAlign: 'right', flexShrink: 0 }}>{d.value.toFixed(1)}{suffix}</div>
        </div>
      ))}
    </div>
  )
}

// Grouped bars: correct (green) vs incorrect (coral) per step.
function GroupedBarChart({ data }) {
  const maxVal = Math.max(...data.map((d) => d.correct + d.incorrect), 1)
  return (
    <div>
      <div style={{ display: 'flex', gap: 16, marginBottom: 14, fontSize: 12.5 }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#7FA987', display: 'inline-block' }} /> Correct</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 11, height: 11, borderRadius: 3, background: '#E88C7D', display: 'inline-block' }} /> Incorrect</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20, height: 180, paddingTop: 10 }}>
        {data.map((d) => (
          <div key={d.name} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 150 }}>
              <div title={`Correct: ${d.correct}`} style={{ width: 18, height: `${(d.correct / maxVal) * 100}%`, background: '#7FA987', borderRadius: '4px 4px 0 0' }} />
              <div title={`Incorrect: ${d.incorrect}`} style={{ width: 18, height: `${(d.incorrect / maxVal) * 100}%`, background: '#E88C7D', borderRadius: '4px 4px 0 0' }} />
            </div>
            <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{d.name}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Confusion matrix as a colored grid.
function ConfusionHeatmap({ matrix, labels, realIndices, shortLabel }) {
  // find max value among real cells for color scaling
  let maxCell = 1
  realIndices.forEach((i) => realIndices.forEach((j) => { maxCell = Math.max(maxCell, matrix[i]?.[j] || 0) }))

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 12 }}>
        <thead>
          <tr>
            <td></td>
            {realIndices.map((j) => (
              <th key={j} style={{ padding: 8, color: 'var(--ink-soft)', fontWeight: 500, whiteSpace: 'nowrap' }}>{shortLabel(labels[j])}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {realIndices.map((i) => (
            <tr key={i}>
              <th style={{ padding: 8, color: 'var(--ink-soft)', fontWeight: 500, textAlign: 'right', whiteSpace: 'nowrap' }}>{shortLabel(labels[i])}</th>
              {realIndices.map((j) => {
                const val = matrix[i]?.[j] || 0
                const isDiag = i === j
                const intensity = val / maxCell
                const bg = val === 0 ? 'transparent'
                  : isDiag ? `rgba(127,169,135,${0.25 + intensity * 0.6})`
                  : `rgba(232,140,125,${0.2 + intensity * 0.6})`
                return (
                  <td key={j} style={{
                    padding: '12px 16px', textAlign: 'center', background: bg,
                    fontWeight: isDiag ? 600 : 400, border: '1px solid var(--crease)', minWidth: 44,
                  }}>
                    {val}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Th({ children }) {
  return <th style={{ padding: '10px 16px', fontSize: 12, color: 'var(--ink-soft)', fontWeight: 500 }}>{children}</th>
}
function Td({ children, ...props }) {
  return <td style={{ padding: '10px 16px' }} {...props}>{children}</td>
}
