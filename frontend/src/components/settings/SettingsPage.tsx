import { useEffect, useState } from 'react'
import { AlertCircle, Check, Moon, RefreshCw, Sun, Trash2 } from 'lucide-react'
import { CardHead } from '../common/CardHead'
import { Modal } from '../common/Modal'
import { PageIntro } from '../common/PageIntro'
import {
  STORAGE_KEYS,
  SUPPORTED_CURRENCIES,
  SupportedCurrency,
  getSavedCurrency,
  isValidCurrency,
  setSavedCurrency,
} from '../../utils/storage'
import {
  API_BASE_URL,
  checkBackendHealth,
  type BackendHealthResponse,
} from '../../services/predictionService'

type SettingsPageProps = {
  dark: boolean
  setDark: (dark: boolean) => void
  userName: string
  setUserName: (name: string) => void
  clear: () => void
}

export function SettingsPage({ dark, setDark, userName, setUserName, clear }: SettingsPageProps) {
  const [confirm, setConfirm] = useState(false)
  const [localName, setLocalName] = useState(userName)
  const [localCurrency, setLocalCurrency] = useState<SupportedCurrency>(getSavedCurrency)
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [diagLoading, setDiagLoading] = useState(false)
  const [diagHealth, setDiagHealth] = useState<BackendHealthResponse | null>(null)
  const [diagLatency, setDiagLatency] = useState<number | null>(null)
  const [diagError, setDiagError] = useState<string | null>(null)

  const runDiagnostics = async () => {
    setDiagLoading(true)
    setDiagError(null)
    const start = performance.now()
    try {
      const res = await checkBackendHealth()
      const latency = Math.round(performance.now() - start)
      setDiagHealth(res)
      setDiagLatency(latency)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Backend unreachable'
      setDiagError(msg)
      setDiagHealth(null)
    } finally {
      setDiagLoading(false)
    }
  }

  useEffect(() => {
    runDiagnostics()
  }, [])

  const handleSaveProfile = () => {
    const trimmed = localName.trim() || 'Guest Applicant'
    if (!isValidCurrency(localCurrency)) {
      setFeedback({ type: 'error', message: 'Please select a valid currency option.' })
      setTimeout(() => setFeedback(null), 3000)
      return
    }

    try {
      setUserName(trimmed)
      localStorage.setItem(STORAGE_KEYS.USER_NAME, trimmed)
      const success = setSavedCurrency(localCurrency)
      if (!success) {
        throw new Error('Failed to persist currency')
      }
      setFeedback({ type: 'success', message: 'Preferences saved successfully' })
      setTimeout(() => setFeedback(null), 2500)
    } catch {
      setFeedback({ type: 'error', message: 'Failed to save preferences to storage.' })
      setTimeout(() => setFeedback(null), 3000)
    }
  }

  return (
    <>
      <PageIntro
        eyebrow="PREFERENCES"
        title="Settings"
        text="Manage your visual appearance, profile attributes, and local application data."
      />

      <div className="settings-grid">
        <div className="card setting-card">
          <CardHead
            title="Appearance"
            subtitle="Choose how LoanGuard looks on this device"
          />
          <div className="theme-options">
            <button
              type="button"
              className={!dark ? 'selected' : ''}
              onClick={() => setDark(false)}
              aria-label="Select Light theme"
            >
              <Sun size={20} />
              <span>
                <strong>Light</strong>
                <small>Bright and clear</small>
              </span>
              {!dark && <Check size={18} />}
            </button>

            <button
              type="button"
              className={dark ? 'selected' : ''}
              onClick={() => setDark(true)}
              aria-label="Select Dark theme"
            >
              <Moon size={20} />
              <span>
                <strong>Dark</strong>
                <small>Sleek and easy on the eyes</small>
              </span>
              {dark && <Check size={18} />}
            </button>
          </div>
        </div>

        <div className="card setting-card">
          <CardHead
            title="Profile preferences"
            subtitle="Used only for this local guest session"
          />
          <div className="field" style={{ margin: '18px 22px' }}>
            <label htmlFor="settings-display-name">Display Name</label>
            <input
              id="settings-display-name"
              value={localName}
              onChange={(e) => setLocalName(e.target.value)}
              placeholder="e.g. Arjun Sharma"
            />
          </div>

          <div className="field" style={{ margin: '18px 22px' }}>
            <label htmlFor="settings-currency">Default Currency</label>
            <select
              id="settings-currency"
              value={localCurrency}
              onChange={(e) => {
                const val = e.target.value
                if (isValidCurrency(val)) {
                  setLocalCurrency(val)
                }
              }}
            >
              {SUPPORTED_CURRENCIES.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
            <small
              style={{
                display: 'block',
                marginTop: '6px',
                color: 'var(--muted)',
                fontSize: '0.75rem',
                lineHeight: '1.4',
              }}
            >
              Portfolio models and underwriting datasets evaluate in INR. Selected currency preference is saved for profile tracking (cross-currency rate conversion is planned for future releases).
            </small>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '0 22px 18px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              className="primary"
              onClick={handleSaveProfile}
              aria-label="Save preferences"
            >
              {feedback?.type === 'success' ? (
                <>
                  <Check size={17} /> Saved
                </>
              ) : (
                'Save preferences'
              )}
            </button>

            {feedback && (
              <span
                role="status"
                aria-live="polite"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '0.85rem',
                  fontWeight: 500,
                  color:
                    feedback.type === 'success'
                      ? 'var(--green, #10b981)'
                      : 'var(--red, #ef4444)',
                }}
              >
                {feedback.type === 'success' ? (
                  <Check size={16} />
                ) : (
                  <AlertCircle size={16} />
                )}
                {feedback.message}
              </span>
            )}
          </div>
        </div>

        <div className="card setting-card">
          <CardHead
            title="API & model diagnostics"
            subtitle="Verified status of connected inference backend"
            action={
              <button
                type="button"
                className="text-btn"
                onClick={runDiagnostics}
                disabled={diagLoading}
                aria-label="Test API connection"
              >
                <RefreshCw size={13} style={{ marginRight: '4px' }} />
                {diagLoading ? 'Checking…' : 'Test connection'}
              </button>
            }
          />
          <div className="summary" style={{ padding: '4px 0 8px' }}>
            <div className="summary-row">
              <span>Service endpoint</span>
              <code style={{ fontSize: '11px' }}>{API_BASE_URL}</code>
            </div>
            <div className="summary-row">
              <span>Health status</span>
              <strong>
                {diagLoading ? (
                  'Testing…'
                ) : diagHealth?.status === 'ok' ? (
                  <span style={{ color: 'var(--approved)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <i style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }} />
                    Connected (HTTP 200)
                  </span>
                ) : (
                  <span style={{ color: 'var(--declined)', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                    <i style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor' }} />
                    {diagError || 'Offline / Degraded'}
                  </span>
                )}
              </strong>
            </div>
            <div className="summary-row">
              <span>Model pipeline</span>
              <strong>
                {diagHealth?.model_loaded ? `Active (v${diagHealth.model_version})` : 'Not loaded'}
              </strong>
            </div>
            {diagLatency !== null && (
              <div className="summary-row">
                <span>Round-trip latency</span>
                <strong>{diagLatency} ms</strong>
              </div>
            )}
          </div>
        </div>

        <div className="card setting-card danger-zone">
          <CardHead
            title="Data management"
            subtitle="Control application records stored in this browser"
          />
          <div className="danger-row">
            <div>
              <strong>Clear prediction history</strong>
              <p>Permanently remove all locally saved evaluation records.</p>
            </div>
            <button
              type="button"
              className="danger"
              onClick={() => setConfirm(true)}
            >
              <Trash2 size={16} />
              Clear history
            </button>
          </div>
        </div>
      </div>

      {confirm && (
        <Modal title="Clear prediction history?" close={() => setConfirm(false)}>
          <p className="modal-text">
            This will permanently remove every locally stored loan evaluation from this browser.
            This action cannot be undone.
          </p>
          <div className="modal-actions">
            <button className="secondary" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button
              className="danger"
              onClick={() => {
                clear()
                setConfirm(false)
              }}
            >
              <Trash2 size={16} />
              Confirm and delete all
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
