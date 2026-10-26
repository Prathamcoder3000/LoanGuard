import { useEffect, useState } from 'react'
import type { Application } from '../../types'
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Cpu,
  Layers,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { Empty } from '../common/Empty'
import { PageIntro } from '../common/PageIntro'
import {
  checkBackendHealth,
  fetchModelInfo,
  type BackendHealthResponse,
  type BackendModelInfoResponse,
} from '../../services/predictionService'

type InsightsProps = {
  apps: Application[]
}

export function Insights({ apps }: InsightsProps) {
  const [modelInfo, setModelInfo] = useState<BackendModelInfoResponse | null>(null)
  const [health, setHealth] = useState<BackendHealthResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadBackendMetadata = async () => {
    setLoading(true)
    setError(null)
    try {
      const [infoRes, healthRes] = await Promise.all([
        fetchModelInfo(),
        checkBackendHealth(),
      ])
      setModelInfo(infoRes)
      setHealth(healthRes)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not retrieve model metadata from backend'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBackendMetadata()
  }, [])

  const approved = apps.filter((a) => a.outcome === 'Approved').length
  const notApproved = apps.length - approved
  const zones = ['Urban', 'Semi-Urban', 'Rural']

  const isModelOperational =
    health?.status === 'ok' && health?.model_loaded === true

  return (
    <>
      <PageIntro
        eyebrow="MODEL GOVERNANCE & TRANSPARENCY"
        title="Model insights"
        text="Inspect live machine-learning model specifications, offline evaluation benchmarks, and your local portfolio activity."
      />

      {/* Model Service Status Banner */}
      {loading ? (
        <div className="card model-banner">
          <div className="spinner" style={{ borderColor: 'var(--line)', borderTopColor: 'var(--primary)' }} />
          <div>
            <h3>Connecting to model service…</h3>
            <p>Querying FastAPI inference engine and loading verified model metadata.</p>
          </div>
        </div>
      ) : error ? (
        <div className="card model-banner" style={{ borderLeft: '4px solid #ef4444' }}>
          <div className="model-icon" style={{ background: '#fef2f2', color: '#dc2626' }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <div className="status-line">
              <h3>Model service unavailable</h3>
              <Badge text="Backend offline" tone="red" />
            </div>
            <p>{error}</p>
          </div>
          <button
            type="button"
            className="secondary"
            onClick={loadBackendMetadata}
            style={{ marginLeft: 'auto' }}
          >
            <RefreshCw size={14} /> Retry connection
          </button>
        </div>
      ) : (
        modelInfo && (
          <div className="card model-banner">
            <div className="model-icon">
              <Cpu size={24} />
            </div>
            <div>
              <div className="status-line">
                <h3>{modelInfo.model_name}</h3>
                <Badge
                  text={isModelOperational ? 'Operational' : 'Degraded'}
                  tone={isModelOperational ? 'green' : 'amber'}
                />
              </div>
              <p>
                Framework: <strong>{modelInfo.framework}</strong> · Target:{' '}
                <code>{modelInfo.target_column}</code> · Version:{' '}
                <strong>v{modelInfo.model_version}</strong>
              </p>
            </div>
            <div className="model-meta">
              <span>Service status</span>
              <strong>
                <i
                  style={{
                    backgroundColor: isModelOperational ? '#10b981' : '#f59e0b',
                  }}
                />
                {isModelOperational ? 'Live & Ready' : 'Degraded'}
              </strong>
            </div>
          </div>
        )
      )}

      {/* Offline Test Evaluation Benchmarks */}
      {modelInfo && (
        <div className="insight-grid" style={{ marginTop: '18px' }}>
          <div className="card chart-card">
            <CardHead
              title="Offline evaluation benchmarks"
              subtitle={`Evaluated on held-out test split ${
                modelInfo.test_metrics_summary?.evaluation_sample_size != null
                  ? `(n=${modelInfo.test_metrics_summary.evaluation_sample_size})`
                  : '(sample size unavailable)'
              }`}
            />
            <div style={{ padding: '20px 22px' }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '14px',
                  marginBottom: '16px',
                }}
              >
                <div className="stat-card" style={{ minHeight: 'auto', padding: '14px' }}>
                  <span className="stat-label">Test Accuracy</span>
                  <strong className="stat-value" style={{ fontSize: '22px' }}>
                    {modelInfo.test_metrics_summary?.test_accuracy != null
                      ? `${(modelInfo.test_metrics_summary.test_accuracy * 100).toFixed(1)}%`
                      : 'Unavailable'}
                  </strong>
                  <small>Correct overall predictions</small>
                </div>
                <div className="stat-card" style={{ minHeight: 'auto', padding: '14px' }}>
                  <span className="stat-label">ROC-AUC Score</span>
                  <strong className="stat-value" style={{ fontSize: '22px' }}>
                    {modelInfo.test_metrics_summary?.test_roc_auc != null
                      ? modelInfo.test_metrics_summary.test_roc_auc.toFixed(4)
                      : 'Unavailable'}
                  </strong>
                  <small>Discriminative capability</small>
                </div>
                <div className="stat-card" style={{ minHeight: 'auto', padding: '14px' }}>
                  <span className="stat-label">Balanced Accuracy</span>
                  <strong className="stat-value" style={{ fontSize: '22px' }}>
                    {modelInfo.test_metrics_summary?.test_balanced_accuracy != null
                      ? `${(modelInfo.test_metrics_summary.test_balanced_accuracy * 100).toFixed(1)}%`
                      : 'Unavailable'}
                  </strong>
                  <small>Adjusted for class balance</small>
                </div>
                <div className="stat-card" style={{ minHeight: 'auto', padding: '14px' }}>
                  <span className="stat-label">Macro F1 Score</span>
                  <strong className="stat-value" style={{ fontSize: '22px' }}>
                    {modelInfo.test_metrics_summary?.macro_f1 != null
                      ? modelInfo.test_metrics_summary.macro_f1.toFixed(4)
                      : 'Unavailable'}
                  </strong>
                  <small>Harmonic mean of precision & recall</small>
                </div>
              </div>
              <p style={{ fontSize: '11px', color: 'var(--muted)', lineHeight: '1.45' }}>
                Note: Offline evaluation metrics represent aggregate model performance on historical test data. They do not represent guaranteed confidence in an individual applicant&apos;s decision.
              </p>
            </div>
          </div>

          <div className="card chart-card">
            <CardHead
              title="Evaluated feature schema"
              subtitle={`${modelInfo.feature_columns?.length ?? 0} features mapped by preprocessing pipeline`}
            />
            <div style={{ padding: '20px 22px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
                {(modelInfo.feature_columns ?? []).map((col) => (
                  <span
                    key={col}
                    style={{
                      fontSize: '11px',
                      padding: '5px 10px',
                      borderRadius: '6px',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--line)',
                      fontFamily: 'monospace',
                    }}
                  >
                    {col}
                  </span>
                ))}
              </div>
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '8px',
                  background: 'var(--surface-2)',
                  fontSize: '11px',
                  color: 'var(--muted)',
                  display: 'flex',
                  gap: '8px',
                  alignItems: 'flex-start',
                }}
              >
                <Layers size={16} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--primary)' }} />
                <span>
                  Feature transformation is executed via a scikit-learn <code>ColumnTransformer</code> pipeline incorporating median numeric imputation, robust scaling, and one-hot encoding with novel category safety.
                </span>
              </div>

              {modelInfo.selected_hyperparameters && Object.keys(modelInfo.selected_hyperparameters).length > 0 && (
                <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--line)' }}>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Estimator Hyperparameters
                  </span>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                    {Object.entries(modelInfo.selected_hyperparameters).map(([key, val]) => (
                      <span
                        key={key}
                        style={{
                          fontSize: '11px',
                          padding: '3px 8px',
                          borderRadius: '4px',
                          background: 'var(--surface-2)',
                          border: '1px solid var(--line)',
                          fontFamily: 'monospace',
                        }}
                      >
                        {key}: <strong>{String(val)}</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Aggregate Portfolio Activity */}
      <div className="insight-grid" style={{ marginTop: '18px' }}>
        <div className="card chart-card">
          <CardHead
            title="Application outcomes"
            subtitle="Local session activity (evaluations stored in this browser)"
          />
          {apps.length ? (
            <div className="bar-chart">
              <Bar label="Approved" value={approved} total={apps.length} />
              <Bar label="Not approved" value={notApproved} total={apps.length} red />
            </div>
          ) : (
            <Empty
              icon={<BarChart3 />}
              title="No session evaluations yet"
              text="Assess loan applications to populate this portfolio distribution."
            />
          )}
        </div>

        <div className="card chart-card">
          <CardHead
            title="Property zone distribution"
            subtitle="Geographic zones across evaluated applications"
          />
          {apps.length ? (
            <div className="bar-chart">
              {zones.map((zone) => {
                const count = apps.filter((a) => a.zone === zone).length
                return (
                  <Bar
                    key={zone}
                    label={zone}
                    value={count}
                    total={apps.length}
                  />
                )
              })}
            </div>
          ) : (
            <Empty
              icon={<BarChart3 />}
              title="No geographic data yet"
              text="Property distribution will appear once applications are evaluated."
            />
          )}
        </div>
      </div>

      {/* Responsible AI & Transparency Disclosure */}
      <div className="card transparency" style={{ marginTop: '18px' }}>
        <ShieldCheck size={28} />
        <div>
          <h3>Underwriting Transparency & Model Limitations</h3>
          <p>
            LoanGuard&apos;s machine-learning pipeline predicts historical underwriting approval outcomes (<code>Loan_Status</code>) based on applicant financial profile and credit history indicators. A predicted approval reflects alignment with historical institutional guidelines; it does not constitute a credit score, a guaranteed loan offer, or a statistical model of loan default probability. LoanGuard is designed as an advisory decision-support system.
          </p>
        </div>
      </div>
    </>
  )
}

function Bar({
  label,
  value,
  total,
  red,
}: {
  label: string
  value: number
  total: number
  red?: boolean
}) {
  const percentage = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="bar-row">
      <div>
        <span>{label}</span>
        <strong>
          {value} ({percentage}%)
        </strong>
      </div>
      <div className="track" role="progressbar" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100} aria-label={`${label}: ${percentage}%`}>
        <span
          className={red ? 'red' : ''}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
