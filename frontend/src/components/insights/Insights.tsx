import type { Application } from '../../types'
import { BarChart3, CircleGauge, ShieldCheck } from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { Empty } from '../common/Empty'
import { PageIntro } from '../common/PageIntro'

type InsightsProps = {
  apps: Application[]
}

export function Insights({ apps }: InsightsProps) {
  const approved = apps.filter((a) => a.outcome === 'Approved').length
  const notApproved = apps.length - approved
  const zones = ['Urban', 'Semi-Urban', 'Rural']

  return (
    <>
      <PageIntro
        eyebrow="MODEL TRANSPARENCY"
        title="Model insights"
        text="Understand the current demo service and inspect your locally stored application mix."
      />

      <div className="model-banner card">
        <div className="model-icon">
          <CircleGauge size={24} />
        </div>
        <div>
          <div className="status-line">
            <h3>LoanGuard deterministic demo</h3>
            <Badge text="Demo active" tone="green" />
          </div>
          <p>Client-side rules engine · No trained ML model or API connected in Phase 1</p>
        </div>
        <div className="model-meta">
          <span>Service status</span>
          <strong>
            <i /> Operational (Local)
          </strong>
        </div>
      </div>

      <div className="insight-grid">
        <div className="card chart-card">
          <CardHead
            title="Application outcomes"
            subtitle="Based on your local evaluation history"
          />
          {apps.length ? (
            <div className="bar-chart">
              <Bar label="Approved" value={approved} total={apps.length} />
              <Bar label="Not approved" value={notApproved} total={apps.length} red />
            </div>
          ) : (
            <Empty
              icon={<BarChart3 />}
              title="Not enough data"
              text="Complete predictions to populate this outcome distribution."
            />
          )}
        </div>

        <div className="card chart-card">
          <CardHead
            title="Property distribution"
            subtitle="Geographic zones across assessed applications"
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
              title="No distribution yet"
              text="Property distribution will appear once predictions are saved."
            />
          )}
        </div>
      </div>

      <div className="card transparency">
        <ShieldCheck size={28} />
        <div>
          <h3>Built for honest, transparent prototyping</h3>
          <p>
            Scores and decisions in Phase 1 are calculated strictly via client-side deterministic
            heuristics. They do not represent financial advice, trained model weights, statistical
            probabilities, or real lending decisions. In Phase 6, this boundary will be connected
            to a trained machine-learning model served via a FastAPI REST endpoint.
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
      <div className="track">
        <span
          className={red ? 'red' : ''}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  )
}
