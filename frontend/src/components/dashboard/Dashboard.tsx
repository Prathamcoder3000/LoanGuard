import type { CSSProperties } from 'react'
import type { Application, Page } from '../../types'
import { Check, ChevronRight, FileText, History, Plus, X } from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { Empty } from '../common/Empty'
import { Stat } from '../common/Stat'
import { Step } from '../common/Step'
import { formatINR } from '../../utils/finance'

type DashboardProps = {
  apps: Application[]
  go: (p: Page) => void
  userName?: string
}

export function Dashboard({ apps, go, userName = 'Arjun' }: DashboardProps) {
  const approved = apps.filter((a) => a.outcome === 'Approved').length
  const rate = apps.length ? Math.round((approved / apps.length) * 100) : 0
  const firstName = userName.split(' ')[0] || 'there'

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

      <section className="grid-main">
        <div className="card recent">
          <CardHead
            title="Recent evaluations"
            subtitle="Latest underwriting decisions recorded in this session"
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
                <div className="recent-row" key={a.id}>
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
                  <Badge outcome={a.outcome} />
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
    </>
  )
}
