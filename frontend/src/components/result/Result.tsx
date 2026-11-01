import type { Application, FeatureContribution, Page } from '../../types'
import {
  Check,
  Clock3,
  History,
  Info,
  Plus,
  Printer,
  Sparkles,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { formatINR } from '../../utils/finance'
import { ApplicationPrintReportPortal } from '../common/ApplicationPrintReport'

type ResultProps = {
  app: Application
  go: (p: Page) => void
}

export function Result({ app, go }: ResultProps) {
  const approved = app.outcome === 'Approved'
  const explanation = app.explanation
  const probabilityPct =
    app.approvalProbability !== undefined
      ? (app.approvalProbability * 100).toFixed(1)
      : String(app.score)

  return (
    <>
      <div className="result-wrap print:hidden">
        <div className={`result-hero ${approved ? 'approved' : 'declined'}`}>
        <div className="result-symbol" aria-hidden="true">
          {approved ? <Check /> : <X />}
        </div>
        <span className="eyebrow">
          {app.modelVersion ? `ML MODEL v${app.modelVersion} PREDICTION RESULT` : 'PREDICTION RESULT'}
        </span>
        <h1>{app.outcome}</h1>
        <p>
          {app.message ||
            (approved
              ? 'The applicant satisfies machine learning underwriting criteria.'
              : 'The applicant does not satisfy current underwriting threshold.')}
        </p>

        {/* 3-Pillar Distinct Assessment Metrics */}
        <div className="result-pillars-grid" aria-label="Key decision indicators">
          <div className="result-pillar-card">
            <span className="pillar-label">Predicted Decision</span>
            <strong className={`pillar-val ${approved ? 'text-green' : 'text-red'}`}>{app.outcome}</strong>
            <span className="pillar-sub">ML Classification</span>
          </div>

          <div className="result-pillar-card">
            <span className="pillar-label">Approval Probability</span>
            <strong className="pillar-val">{probabilityPct}%</strong>
            <span className="pillar-sub">Calibrated TreeSHAP</span>
          </div>

          <div className="result-pillar-card">
            <span className="pillar-label">Risk Tier Category</span>
            <strong className="pillar-val">{app.risk} Risk</strong>
            <span className="pillar-sub">
              {app.risk === 'Low'
                ? 'Prime tier'
                : app.risk === 'High'
                ? 'High volatility'
                : 'Standard review'}
            </span>
          </div>
        </div>

        <div
          className="score-line"
          role="progressbar"
          aria-valuenow={app.score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Underwriting approval score: ${app.score} out of 100`}
        >
          <span style={{ width: `${app.score}%` }} />
        </div>
        <div className="score-meta">
          <strong>Underwriting score: {app.score}/100</strong>
          {app.approvalProbability !== undefined && (
            <span style={{ fontSize: '12px', color: 'var(--muted)', fontWeight: 600 }}>
              Calibrated ML Probability: {(app.approvalProbability * 100).toFixed(1)}%
            </span>
          )}
          <Badge
            text={
              app.risk === 'Low'
                ? 'Low Risk Tier'
                : app.risk === 'High'
                ? 'High Risk Tier'
                : 'Moderate Risk Tier'
            }
            tone={app.risk === 'Low' ? 'green' : app.risk === 'High' ? 'red' : 'amber'}
          />
        </div>
      </div>

      <div className="result-grid">
        <div className="card">
          <CardHead
            title="Explainable AI & Key Decision Drivers"
            subtitle="Local TreeSHAP attributions showing directional influence on approval probability"
          />

          {explanation ? (
            <>
              {/* Plain-English Executive Summary Banner */}
              <div className="xai-summary-banner">
                <Sparkles size={18} />
                <div>
                  <strong>Key Model Driver:</strong> {explanation.summary}
                </div>
              </div>

              {/* Baseline vs Assessed Probability Bar */}
              <div className="xai-waterfall-meta">
                <span>
                  Base Portfolio Approval Rate: <strong>{(explanation.base_probability * 100).toFixed(1)}%</strong>
                </span>
                <span>
                  Assessed Approval Probability:{' '}
                  <strong>
                    {app.approvalProbability !== undefined
                      ? `${(app.approvalProbability * 100).toFixed(1)}%`
                      : `${app.score}%`}
                  </strong>
                </span>
              </div>

              {/* Top Influential Features List */}
              <div className="xai-drivers-list">
                {explanation.top_drivers.map((driver) => (
                  <DriverItem key={driver.feature} driver={driver} />
                ))}
              </div>

              {/* Statistical Association & Responsible AI Disclaimer */}
              <div className="xai-disclaimer-card" role="note">
                <Info size={16} />
                <div>
                  <strong>Responsible AI & Statistical Association Disclosure: </strong>
                  {explanation.causal_disclaimer}{' '}
                  Assessed approval probability measures historical underwriter approval patterns, not true default risk or guaranteed repayment capacity. Human underwriter review is mandatory.
                </div>
              </div>
            </>
          ) : (
            /* Fallback Profile Indicators */
            <div className="factors">
              <Factor
                good={app.credit === 'Good'}
                title="Credit context"
                text={`${app.credit} credit history selected`}
              />
              <Factor
                good={app.income >= 50000}
                title="Household income"
                text={`${formatINR(app.income)} per month`}
              />
              <Factor
                good={app.amount <= 25}
                title="Requested amount"
                text={`${formatINR(app.amount * 100000)} over ${app.term / 12} years`}
              />
              <Factor
                good={app.zone !== 'Rural'}
                title="Property zone"
                text={`${app.zone} property area`}
              />
            </div>
          )}
        </div>

        <div className="card summary">
          <CardHead title="Application summary" subtitle="Details of submitted profile" />
          <SummaryRow label="Reference ID" value={app.id} />
          {app.approvalProbability !== undefined && (
            <SummaryRow label="Approval probability" value={`${(app.approvalProbability * 100).toFixed(1)}%`} />
          )}
          {explanation && (
            <SummaryRow
              label="Portfolio baseline"
              value={`${(explanation.base_probability * 100).toFixed(1)}%`}
            />
          )}
          <SummaryRow
            label="Assessed risk tier"
            value={`${app.risk} risk`}
          />
          {app.modelVersion && (
            <SummaryRow label="Model version" value={`v${app.modelVersion}`} />
          )}
          <SummaryRow label="Loan amount" value={formatINR(app.amount * 100000)} />
          <SummaryRow label="Household income" value={`${formatINR(app.income)} / mo`} />
          <SummaryRow label="Term" value={`${app.term / 12} years (${app.term} months)`} />
          <SummaryRow label="Property zone" value={app.zone} />
          <SummaryRow label="Education" value={app.education} />
        </div>
      </div>

      <div className="result-actions">
        <button
          type="button"
          className="secondary"
          onClick={() => window.print()}
          title="Print or save PDF assessment"
        >
          <Printer size={16} />
          Print assessment
        </button>
        <button className="secondary" onClick={() => go('history')}>
          <History size={16} />
          View in history
        </button>
        <button className="secondary" onClick={() => go('dashboard')}>
          Back to dashboard
        </button>
        <button className="primary" onClick={() => go('prediction')}>
          <Plus size={17} />
          Another prediction
        </button>
      </div>
    </div>

    {/* Dedicated Institutional A4 Print Document Portal */}
    <ApplicationPrintReportPortal app={app} />
  </>
  )
}

function DriverItem({ driver }: { driver: FeatureContribution }) {
  const isFavorable = driver.direction === 'favorable'
  const isUnfavorable = driver.direction === 'unfavorable'
  const pctStr = `${driver.contribution >= 0 ? '+' : ''}${(driver.contribution * 100).toFixed(1)}%`
  const barWidth = Math.min(100, Math.max(12, Math.round(Math.abs(driver.contribution) * 220)))

  return (
    <div className={`xai-driver-item ${driver.direction}`}>
      <div className={`xai-driver-icon ${driver.direction}`} aria-hidden="true">
        {isFavorable ? (
          <TrendingUp size={16} />
        ) : isUnfavorable ? (
          <TrendingDown size={16} />
        ) : (
          <Clock3 size={16} />
        )}
      </div>
      <div className="xai-driver-body">
        <div className="xai-driver-header">
          <div className="xai-driver-title">
            <span>{driver.feature}</span>
            <span className="xai-driver-value">({driver.value_display})</span>
          </div>
          <div className="xai-driver-badges">
            <span className={`xai-delta-badge ${driver.direction}`}>{pctStr}</span>
            <span className="xai-impact-tag">{driver.impact_level} impact</span>
          </div>
        </div>

        {/* Visual Attribution Proportion Meter */}
        <div
          className="xai-driver-meter-track"
          role="progressbar"
          aria-valuenow={barWidth}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${driver.feature} contribution magnitude`}
        >
          <div
            className={`xai-driver-meter-fill ${driver.direction}`}
            style={{ width: `${barWidth}%` }}
          />
        </div>

        <div className="xai-driver-desc">{driver.description}</div>
      </div>
    </div>
  )
}

function Factor({ good, title, text }: { good: boolean; title: string; text: string }) {
  return (
    <div className="factor">
      <div className={good ? 'good' : 'neutral'} aria-hidden="true">
        {good ? <Check /> : <Clock3 />}
      </div>
      <div>
        <strong>{title}</strong>
        <span>{text}</span>
      </div>
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
