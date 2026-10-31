import { useState, type CSSProperties } from 'react'
import type { Application, Page } from '../../types'
import {
  Check,
  ChevronRight,
  FileText,
  History,
  Plus,
  Wallet,
  X,
} from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { Empty } from '../common/Empty'
import { Modal } from '../common/Modal'
import { Stat } from '../common/Stat'
import { Step } from '../common/Step'
import { formatINR } from '../../utils/finance'

type DashboardProps = {
  apps: Application[]
  go: (p: Page) => void
  userName?: string
}

export function Dashboard({ apps, go, userName = 'Arjun' }: DashboardProps) {
  const [selectedApp, setSelectedApp] = useState<Application | null>(null)
  const approved = apps.filter((a) => a.outcome === 'Approved').length
  const rate = apps.length ? Math.round((approved / apps.length) * 100) : 0
  const firstName = userName.split(' ')[0] || 'there'

  const totalCapital = apps.reduce((acc, a) => acc + (a.amount || 0) * 100000, 0)
  const lowRiskCount = apps.filter((a) => a.risk === 'Low').length
  const modRiskCount = apps.filter((a) => a.risk === 'Moderate').length
  const highRiskCount = apps.filter((a) => a.risk === 'High').length
  const lowRiskPct = apps.length ? Math.round((lowRiskCount / apps.length) * 100) : 0
  const modRiskPct = apps.length ? Math.round((modRiskCount / apps.length) * 100) : 0
  const highRiskPct = apps.length ? Math.max(0, 100 - lowRiskPct - modRiskPct) : 0

  return (
    <>
      <section className="welcome">
        <div>
          <span className="eyebrow">LOAN INTELLIGENCE PLATFORM</span>
          <h1>Good day, {firstName}.</h1>
          <p>Review your portfolio activity and assess a new loan application.</p>
        </div>
        <button className="primary" onClick={() => go('prediction')}>
          <Plus size={18} />
          New prediction
        </button>
      </section>

      <section className="stats">
        <Stat
          icon={<FileText />}
          label="Applications analyzed"
          value={String(apps.length)}
          note="Stored securely on this device"
        />
        <Stat
          icon={<Wallet />}
          label="Capital evaluated"
          value={apps.length ? formatINR(totalCapital) : '₹0'}
          note="Cumulative loan principal"
        />
        <Stat
          icon={<Check />}
          label="Approved"
          value={String(approved)}
          note={`${rate}% of applications`}
          tone="green"
        />
        <Stat
          icon={<X />}
          label="Not approved"
          value={String(apps.length - approved)}
          note={`${apps.length ? 100 - rate : 0}% of applications`}
          tone="red"
        />
        <div className="stat-card rate-card">
          <div
            className="ring"
            role="progressbar"
            aria-valuenow={rate}
            aria-valuemin={0}
            aria-valuemax={100}
            style={{ '--rate': `${rate * 3.6}deg` } as CSSProperties}
            aria-label={`Approval rate: ${rate}%`}
          >
            <span>{rate}%</span>
          </div>
          <div>
            <span className="stat-label">Approval rate</span>
            <strong>{apps.length ? 'Current portfolio' : 'No data yet'}</strong>
          </div>
        </div>
      </section>

      {/* Portfolio Risk Distribution Overview */}
      {apps.length > 0 && (
        <section className="card risk-dist-card" aria-label="Portfolio risk tier distribution">
          <div className="risk-dist-header">
            <div>
              <strong className="risk-dist-title">Portfolio Risk Tier Breakdown</strong>
              <p className="risk-dist-subtitle">Machine learning risk segmentation across evaluated applications</p>
            </div>
            <span className="risk-dist-total-badge">{apps.length} Applications</span>
          </div>

          <div
            className="risk-dist-bar-track"
            role="img"
            aria-label={`Portfolio risk distribution: ${lowRiskCount} low risk (${lowRiskPct}%), ${modRiskCount} moderate risk (${modRiskPct}%), ${highRiskCount} high risk (${highRiskPct}%)`}
          >
            {lowRiskPct > 0 && (
              <div
                className="risk-bar-segment low"
                style={{ width: `${lowRiskPct}%` }}
                title={`Low Risk: ${lowRiskCount} (${lowRiskPct}%)`}
              />
            )}
            {modRiskPct > 0 && (
              <div
                className="risk-bar-segment moderate"
                style={{ width: `${modRiskPct}%` }}
                title={`Moderate Risk: ${modRiskCount} (${modRiskPct}%)`}
              />
            )}
            {highRiskPct > 0 && (
              <div
                className="risk-bar-segment high"
                style={{ width: `${highRiskPct}%` }}
                title={`High Risk: ${highRiskCount} (${highRiskPct}%)`}
              />
            )}
          </div>

          <div className="risk-dist-legend">
            <span className="legend-item">
              <span className="legend-dot dot-green" />
              Low Risk: <strong>{lowRiskCount}</strong> ({lowRiskPct}%)
            </span>
            <span className="legend-item">
              <span className="legend-dot dot-amber" />
              Moderate Risk: <strong>{modRiskCount}</strong> ({modRiskPct}%)
            </span>
            <span className="legend-item">
              <span className="legend-dot dot-red" />
              High Risk: <strong>{highRiskCount}</strong> ({highRiskPct}%)
            </span>
          </div>
        </section>
      )}

      <section className="grid-main">
        <div className="card recent">
          <CardHead
            title="Recent evaluations"
            subtitle="Latest underwriting decisions (click any row to view details)"
            action={
              apps.length ? (
                <button className="text-btn" onClick={() => go('history')}>
                  View all <ChevronRight size={15} />
                </button>
              ) : null
            }
          />
          {apps.length ? (
            <div className="recent-list">
              <div className="recent-list-header" aria-hidden="true">
                <span>Application</span>
                <span>Date & Area</span>
                <span>Requested Loan</span>
                <span>Decision</span>
              </div>
              {apps.slice(0, 5).map((a) => (
                <div
                  className="recent-row clickable-row"
                  key={a.id}
                  onClick={() => setSelectedApp(a)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setSelectedApp(a)
                    }
                  }}
                  aria-label={`View details for application ${a.id}, requested ${formatINR(a.amount * 100000)}, ${a.outcome}`}
                >
                  <div className="file-icon">
                    <FileText />
                  </div>
                  <div className="recent-info">
                    <strong>{a.id}</strong>
                    <span>
                      {new Date(a.date).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {a.zone}
                    </span>
                  </div>
                  <strong>{formatINR(a.amount * 100000)}</strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Badge outcome={a.outcome} />
                    <ChevronRight size={16} className="text-[var(--muted)]" aria-hidden="true" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <Empty
              icon={<History />}
              title="No predictions yet"
              text="Assess your first application to see portfolio activity here."
              action={
                <button className="secondary" onClick={() => go('prediction')}>
                  Create prediction
                </button>
              }
            />
          )}
        </div>

        <div className="card quick-card">
          <CardHead title="Quick assessment" subtitle="Evaluate an application in minutes" />
          <div className="steps">
            <Step n="01" title="Enter applicant details" text="Profile, income, and requested loan" />
            <Step n="02" title="Review credit context" text="Credit history and property zone" />
            <Step n="03" title="Run ML assessment" text="Underwriting prediction via ML pipeline" />
          </div>
          <button className="primary wide" onClick={() => go('prediction')}>
            Start assessment <ChevronRight size={17} />
          </button>
        </div>
      </section>

      {/* Application Detail Inspection Modal */}
      {selectedApp && (
        <Modal title={`Application details (${selectedApp.id})`} close={() => setSelectedApp(null)}>
          <div className="summary">
            <div className="summary-group-title">Application Profile</div>
            <div className="summary-row">
              <span>Reference ID</span>
              <strong>{selectedApp.id}</strong>
            </div>
            <div className="summary-row">
              <span>Evaluation Timestamp</span>
              <strong>{new Date(selectedApp.date).toLocaleString('en-IN')}</strong>
            </div>
            <div className="summary-row">
              <span>Property Area</span>
              <strong>{selectedApp.zone}</strong>
            </div>
            <div className="summary-row">
              <span>Education</span>
              <strong>{selectedApp.education}</strong>
            </div>
            <div className="summary-row">
              <span>Credit History</span>
              <strong>{selectedApp.credit}</strong>
            </div>

            <div className="summary-group-title">Financial Parameters</div>
            <div className="summary-row">
              <span>Requested Loan Amount</span>
              <strong>{formatINR(selectedApp.amount * 100000)}</strong>
            </div>
            <div className="summary-row">
              <span>Household Monthly Income</span>
              <strong>{formatINR(selectedApp.income)} / mo</strong>
            </div>
            <div className="summary-row">
              <span>Tenure</span>
              <strong>{`${selectedApp.term / 12} years (${selectedApp.term} months)`}</strong>
            </div>

            <div className="summary-group-title">Machine Learning Decision</div>
            <div className="summary-row">
              <span>Predicted Outcome</span>
              <strong>{selectedApp.outcome}</strong>
            </div>
            {selectedApp.approvalProbability !== undefined && (
              <div className="summary-row">
                <span>Approval Probability</span>
                <strong>{(selectedApp.approvalProbability * 100).toFixed(1)}%</strong>
              </div>
            )}
            <div className="summary-row">
              <span>Underwriting Score</span>
              <strong>{selectedApp.score} / 100</strong>
            </div>
            <div className="summary-row">
              <span>Risk Classification</span>
              <strong>{`${selectedApp.risk} risk`}</strong>
            </div>

            {selectedApp.explanation && (
              <>
                <div className="summary-group-title">Explainable AI Attribution</div>
                <div className="summary-row">
                  <span>Summary</span>
                  <strong>{selectedApp.explanation.summary}</strong>
                </div>
                {selectedApp.explanation.top_drivers.slice(0, 3).map((d) => (
                  <div key={d.feature} className="summary-row">
                    <span>{d.feature}</span>
                    <strong>{`${d.contribution >= 0 ? '+' : ''}${(d.contribution * 100).toFixed(1)}% — ${d.description}`}</strong>
                  </div>
                ))}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}
