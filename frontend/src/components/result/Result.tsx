import type { Application, Page } from '../../types'
import { Check, Clock3, History, Plus, X } from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { formatINR } from '../../utils/finance'

type ResultProps = {
  app: Application
  go: (p: Page) => void
}

export function Result({ app, go }: ResultProps) {
  const approved = app.outcome === 'Approved'

  return (
    <div className="result-wrap">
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
              ML Probability: {(app.approvalProbability * 100).toFixed(1)}%
            </span>
          )}
          <Badge
            text={
              app.risk === 'Low'
                ? 'Favorable indicators'
                : app.risk === 'High'
                ? 'Unfavorable indicators'
                : 'Moderate indicators'
            }
            tone={app.risk === 'Low' ? 'green' : app.risk === 'High' ? 'red' : 'amber'}
          />
        </div>
      </div>

      <div className="result-grid">
        <div className="card">
          <CardHead
            title="Key profile indicators"
            subtitle="Submitted financial and credit context (full 11-feature ML schema detailed in Model Insights)"
          />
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
        </div>

        <div className="card summary">
          <CardHead title="Application summary" subtitle="Details of submitted profile" />
          <SummaryRow label="Reference ID" value={app.id} />
          {app.approvalProbability !== undefined && (
            <SummaryRow label="Approval probability" value={`${(app.approvalProbability * 100).toFixed(1)}%`} />
          )}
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
