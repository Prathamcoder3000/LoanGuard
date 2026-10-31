import { useMemo, useState } from 'react'
import type { Application } from '../../types'
import { ChevronRight, Search, X } from 'lucide-react'
import { Badge } from '../common/Badge'
import { Empty } from '../common/Empty'
import { Modal } from '../common/Modal'
import { PageIntro } from '../common/PageIntro'
import { formatINR } from '../../utils/finance'

type HistoryPageProps = {
  apps: Application[]
}

export function HistoryPage({ apps }: HistoryPageProps) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All')
  const [riskFilter, setRiskFilter] = useState('All')
  const [sort, setSort] = useState<'new' | 'amount' | 'score'>('new')
  const [selected, setSelected] = useState<Application | null>(null)
  const [limit, setLimit] = useState(8)

  const rows = useMemo(() => {
    return apps
      .filter((a) => {
        const matchesOutcome = filter === 'All' || a.outcome === filter
        const matchesRisk =
          riskFilter === 'All' ||
          a.risk?.toLowerCase() === riskFilter.toLowerCase()
        const q = query.trim().toLowerCase()
        const matchesQuery =
          !q ||
          (Boolean(a.id) && a.id.toLowerCase().includes(q)) ||
          (Boolean(a.zone) && a.zone.toLowerCase().includes(q)) ||
          (Boolean(a.education) && a.education.toLowerCase().includes(q)) ||
          (Boolean(a.risk) && a.risk.toLowerCase().includes(q))
        return matchesOutcome && matchesRisk && matchesQuery
      })
      .sort((a, b) => {
        if (sort === 'amount') {
          return b.amount - a.amount
        }
        if (sort === 'score') {
          return b.score - a.score
        }
        return new Date(b.date).getTime() - new Date(a.date).getTime()
      })
  }, [apps, query, filter, riskFilter, sort])

  const hasActiveFilters = Boolean(query || filter !== 'All' || riskFilter !== 'All')

  return (
    <>
      <PageIntro
        eyebrow="APPLICATION RECORDS"
        title="Prediction history"
        text="Review, filter, and inspect past loan evaluations stored on this browser session."
      />

      <div className="card table-card">
        <div className="table-tools">
          <div className="search">
            <Search size={16} />
            <input
              aria-label="Search applications by reference ID or zone"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search reference, zone, or approval profile…"
            />
            {query && (
              <button
                type="button"
                className="icon small-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search query"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter by prediction outcome"
          >
            <option value="All">All Outcomes</option>
            <option value="Approved">Approved</option>
            <option value="Not approved">Not approved</option>
          </select>

          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            aria-label="Filter by risk tier category"
          >
            <option value="All">All Risk Tiers</option>
            <option value="Low">Low Risk</option>
            <option value="Moderate">Moderate Risk</option>
            <option value="High">High Risk</option>
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'new' | 'amount' | 'score')}
            aria-label="Sort applications"
          >
            <option value="new">Newest first</option>
            <option value="amount">Highest loan amount</option>
            <option value="score">Highest score</option>
          </select>
        </div>

        {/* Live Filter / Records Status Counter */}
        <div className="table-status-bar">
          <span className="table-status-text">
            Showing <strong>{Math.min(limit, rows.length)}</strong> of <strong>{rows.length}</strong> applications
            {rows.length !== apps.length && ` (filtered from ${apps.length} total)`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              className="text-btn clear-all-filters-btn"
              onClick={() => {
                setQuery('')
                setFilter('All')
                setRiskFilter('All')
              }}
            >
              Reset all filters
            </button>
          )}
        </div>

        {rows.length ? (
          <>
            <div
              className="table-scroll"
              tabIndex={0}
              role="region"
              aria-label="Application history table, use arrow keys to navigate scrollable records"
            >
              <table>
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Date</th>
                    <th>Loan Amount</th>
                    <th>Property Zone</th>
                    <th>Approval Profile</th>
                    <th>Prediction</th>
                    <th><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, limit).map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.id}</strong>
                      </td>
                      <td>{new Date(a.date).toLocaleDateString('en-IN')}</td>
                      <td>{formatINR(a.amount * 100000)}</td>
                      <td>{a.zone || '—'}</td>
                      <td>
                        <span style={{ fontSize: '12px', fontWeight: 600 }}>
                          {a.risk === 'Low' ? 'Favorable' : a.risk === 'High' ? 'Unfavorable' : a.risk === 'Moderate' ? 'Moderate' : 'Standard'}
                        </span>
                      </td>
                      <td>
                        <Badge outcome={a.outcome} />
                      </td>
                      <td>
                        <button
                          className="icon"
                          onClick={() => setSelected(a)}
                          aria-label={`View full details for application ${a.id}`}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {limit < rows.length && (
              <button className="secondary load" onClick={() => setLimit((v) => v + 8)}>
                Load more applications
              </button>
            )}
          </>
        ) : (
          <Empty
            icon={<Search />}
            title="No applications found"
            text={
              apps.length
                ? 'No records match your active search or filter criteria.'
                : 'Your completed predictions will be recorded here.'
            }
            action={
              hasActiveFilters ? (
                <button
                  className="secondary"
                  onClick={() => {
                    setQuery('')
                    setFilter('All')
                    setRiskFilter('All')
                  }}
                >
                  Clear all filters
                </button>
              ) : undefined
            }
          />
        )}
      </div>

      {selected && (
        <Modal title="Application details" close={() => setSelected(null)}>
          <div className="summary">
            <div className="summary-group-title">Application Profile</div>
            <SummaryItem label="Reference ID" value={selected.id} />
            <SummaryItem
              label="Evaluation Timestamp"
              value={new Date(selected.date).toLocaleString('en-IN')}
            />
            <SummaryItem label="Property Area" value={selected.zone} />
            <SummaryItem label="Education" value={selected.education} />
            <SummaryItem label="Credit History" value={selected.credit} />

            <div className="summary-group-title">Financial Parameters</div>
            <SummaryItem label="Requested Loan Amount" value={formatINR(selected.amount * 100000)} />
            <SummaryItem label="Household Monthly Income" value={`${formatINR(selected.income)} / mo`} />
            <SummaryItem label="Tenure" value={`${selected.term / 12} years (${selected.term} months)`} />

            <div className="summary-group-title">Machine Learning Evaluation</div>
            <SummaryItem
              label="Assessed Score"
              value={`${selected.score} / 100 (${
                selected.risk === 'Low'
                  ? 'Favorable indicators'
                  : selected.risk === 'High'
                  ? 'Unfavorable indicators'
                  : 'Moderate indicators'
              })`}
            />
            <SummaryItem label="Outcome" value={selected.outcome} />
            {selected.approvalProbability !== undefined && (
              <SummaryItem
                label="Approval Probability"
                value={`${(selected.approvalProbability * 100).toFixed(1)}%`}
              />
            )}
            <SummaryItem
              label="Model Version"
              value={selected.modelVersion ? `v${selected.modelVersion} (ML Pipeline)` : 'Legacy / Rule-based evaluation'}
            />
            {selected.message && (
              <SummaryItem label="Decision Note" value={selected.message} />
            )}

            {selected.explanation && (
              <>
                <div className="summary-group-title">Explainable AI Decision Attribution</div>
                <SummaryItem label="Attribution Summary" value={selected.explanation.summary} />
                <SummaryItem
                  label="Portfolio Baseline"
                  value={`${(selected.explanation.base_probability * 100).toFixed(1)}%`}
                />
                {selected.explanation.top_drivers.map((d) => (
                  <SummaryItem
                    key={d.feature}
                    label={`${d.feature} (${d.direction === 'favorable' ? 'Positive' : d.direction === 'unfavorable' ? 'Negative' : 'Neutral'})`}
                    value={`${d.contribution >= 0 ? '+' : ''}${(d.contribution * 100).toFixed(1)}% — ${d.description}`}
                  />
                ))}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  )
}

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="summary-row">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
