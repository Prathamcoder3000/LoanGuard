import { useCallback, useEffect, useState } from 'react'
import type { Application, FeatureContribution, FormData, Page } from '../../types'
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock3,
  Compass,
  History,
  Info,
  Layers,
  Lock,
  Plus,
  Printer,
  Sparkles,
  TrendingDown,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react'
import { Badge } from '../common/Badge'
import { CardHead } from '../common/CardHead'
import { formatINR } from '../../utils/finance'
import { ApplicationPrintReportPortal } from '../common/ApplicationPrintReport'
import { useAuth } from '../../context/AuthContext'
import { predictLoan } from '../../services/predictionService'
import { saveApplication } from '../../services/applicationService'

type ResultProps = {
  app: Application
  go: (p: Page) => void
  onNavigateRoute?: (route: 'landing' | 'login' | 'register' | 'app') => void
  onUpdateApp?: (updated: Application) => void
}

export function Result({ app: initialApp, go, onNavigateRoute, onUpdateApp }: ResultProps) {
  const { isAuthenticated, loading: authLoading } = useAuth()
  const [currentApp, setCurrentApp] = useState<Application>(initialApp)
  const [upgrading, setUpgrading] = useState(false)
  const [upgradeError, setUpgradeError] = useState<string | null>(null)

  // Keep internal app synced if prop changes
  useEffect(() => {
    setCurrentApp(initialApp)
  }, [initialApp])

  // Automatically upgrade guest prediction to authenticated report with genuine TreeSHAP
  // when an authenticated user views an application without explanation.
  const triggerUpgrade = useCallback(
    async (appToUpgrade: Application) => {
      setUpgrading(true)
      setUpgradeError(null)

      try {
        const formPayload: FormData = {
          gender: appToUpgrade.gender || 'Male',
          married: appToUpgrade.married || 'Married',
          dependents: appToUpgrade.dependents || '0',
          education: appToUpgrade.education || 'Graduate',
          selfEmployed: appToUpgrade.selfEmployed || 'No',
          income: String(appToUpgrade.applicantIncome ?? appToUpgrade.income ?? 50000),
          coIncome: String(appToUpgrade.coApplicantIncome ?? 0),
          amount: String(appToUpgrade.amount ?? 20),
          term: String(appToUpgrade.term ?? 360),
          credit: appToUpgrade.credit || 'Good',
          zone: appToUpgrade.zone || 'Semi-Urban',
        }

        const upgradedData = await predictLoan(formPayload)
        const merged: Application = {
          ...appToUpgrade,
          ...upgradedData,
          tier: 'authenticated',
          explanation: upgradedData.explanation,
        }
        setCurrentApp(merged)
        if (onUpdateApp) {
          onUpdateApp(merged)
        }
        try {
          await saveApplication(merged, true)
        } catch {
          // Ignore background save errors
        }
      } catch (err: unknown) {
        console.error('LoanGuard: Failed to upgrade prediction with authenticated SHAP:', err)
        setUpgradeError(err instanceof Error ? err.message : 'Failed to retrieve Explainable AI assessment.')
      } finally {
        setUpgrading(false)
      }
    },
    [onUpdateApp],
  )

  useEffect(() => {
    if (authLoading) return
    if (isAuthenticated && !currentApp.explanation && !upgrading && !upgradeError) {
      triggerUpgrade(currentApp)
    }
  }, [authLoading, isAuthenticated, currentApp, upgrading, upgradeError, triggerUpgrade])

  // Access Tier Evaluation:
  // Access is strictly determined by verified server-side authentication status.
  // Guests are restricted; authenticated users always receive the full premium report.
  const isGuest = !isAuthenticated
  const approved = currentApp.outcome === 'Approved'
  const explanation = currentApp.explanation
  const probabilityPct =
    currentApp.approvalProbability !== undefined
      ? (currentApp.approvalProbability * 100).toFixed(1)
      : String(currentApp.score)

  const handleRegisterClick = () => {
    if (onNavigateRoute) {
      onNavigateRoute('register')
    } else {
      window.location.pathname = '/register'
    }
  }

  const handleLoginClick = () => {
    if (onNavigateRoute) {
      onNavigateRoute('login')
    } else {
      window.location.pathname = '/login'
    }
  }

  return (
    <>
      <div className="result-wrap print:hidden">
        <div className={`result-hero ${approved ? 'approved' : 'declined'}`}>
        <div className="result-symbol" aria-hidden="true">
          {approved ? <Check /> : <X />}
        </div>
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="eyebrow m-0">
            {currentApp.modelVersion ? `ML MODEL v${currentApp.modelVersion} PREDICTION RESULT` : 'PREDICTION RESULT'}
          </span>
          <span
            className={`result-tier-pill ${isGuest ? 'guest' : 'authenticated'}`}
            title={isGuest ? 'Limited guest evaluation report' : 'Complete premium explainability assessment'}
          >
            {isGuest ? (
              <>
                <Lock size={11} /> Guest Report
              </>
            ) : (
              <>
                <Sparkles size={11} /> Premium Assessment
              </>
            )}
          </span>
        </div>
        <h1>{currentApp.outcome}</h1>
        <p>
          {currentApp.message ||
            (approved
              ? 'The applicant satisfies machine learning underwriting criteria.'
              : 'The applicant does not satisfy current underwriting threshold.')}
        </p>

        {/* 3-Pillar Distinct Assessment Metrics */}
        <div className="result-pillars-grid" aria-label="Key decision indicators">
          <div className="result-pillar-card">
            <span className="pillar-label">Predicted Decision</span>
            <strong className={`pillar-val ${approved ? 'text-green' : 'text-red'}`}>{currentApp.outcome}</strong>
            <span className="pillar-sub">ML Classification</span>
          </div>

          <div className="result-pillar-card">
            <span className="pillar-label">Approval Probability</span>
            <strong className="pillar-val">{probabilityPct}%</strong>
            <span className="pillar-sub">Calibrated Probability</span>
          </div>

          <div className="result-pillar-card">
            <span className="pillar-label">Risk Tier Category</span>
            <strong className="pillar-val">{currentApp.risk} Risk</strong>
            <span className="pillar-sub">
              {currentApp.risk === 'Low'
                ? 'Prime tier'
                : currentApp.risk === 'High'
                ? 'High volatility'
                : 'Standard review'}
            </span>
          </div>
        </div>

        <div
          className="score-line"
          role="progressbar"
          aria-valuenow={currentApp.score}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Underwriting approval score: ${currentApp.score} out of 100`}
        >
          <span style={{ width: `${currentApp.score}%` }} />
        </div>
        <div className="score-meta">
          <strong>Underwriting score: {currentApp.score}/100</strong>
          {currentApp.approvalProbability !== undefined && (
            <span style={{ fontSize: '12px', color: 'var(--muted)', fontWeight: 600 }}>
              Calibrated ML Probability: {(currentApp.approvalProbability * 100).toFixed(1)}%
            </span>
          )}
          <Badge
            text={
              currentApp.risk === 'Low'
                ? 'Low Risk Tier'
                : currentApp.risk === 'High'
                ? 'High Risk Tier'
                : 'Moderate Risk Tier'
            }
            tone={currentApp.risk === 'Low' ? 'green' : currentApp.risk === 'High' ? 'red' : 'amber'}
          />
        </div>
      </div>

      <div className="result-grid">
        <div className="card">
          <CardHead
            title={isGuest ? 'General Decision Indicators' : 'Explainable AI & Key Decision Drivers'}
            subtitle={
              isGuest
                ? 'High-level application attributes assessed by the underwriting pipeline'
                : 'Local TreeSHAP attributions showing directional influence on approval probability'
            }
          />

          {upgrading ? (
            <div className="p-8 flex flex-col items-center justify-center text-center">
              <div
                className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin mb-3"
                role="status"
                aria-label="Generating explainable AI assessment"
              />
              <strong className="text-sm text-[var(--text)]">Unlocking Explainable AI Assessment...</strong>
              <p className="text-xs text-[var(--muted)] mt-1">Generating verified TreeSHAP local feature attribution from the underwriting model.</p>
            </div>
          ) : !isGuest && explanation ? (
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
                    {currentApp.approvalProbability !== undefined
                      ? `${(currentApp.approvalProbability * 100).toFixed(1)}%`
                      : `${currentApp.score}%`}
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
          ) : !isGuest && upgradeError ? (
            <div className="p-6 text-center space-y-3">
              <p className="text-xs text-[var(--declined)]">Could not load TreeSHAP attribution: {upgradeError}</p>
              <button
                type="button"
                onClick={() => triggerUpgrade(currentApp)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--primary)] text-[var(--primary-text)] font-medium text-xs hover:bg-[var(--primary-hover)] cursor-pointer"
              >
                Retry Generating Assessment
              </button>
            </div>
          ) : (
            /* Guest / Demo Limited Experience */
            <>
              {/* Only 2-3 general decision indicators */}
              <div className="factors">
                <Factor
                  good={currentApp.credit === 'Good'}
                  title="Credit context"
                  text={`${currentApp.credit} credit profile selected`}
                />
                <Factor
                  good={currentApp.income >= 50000}
                  title="Household income"
                  text={`${formatINR(currentApp.income)} total monthly capacity`}
                />
                <Factor
                  good={currentApp.amount <= 25}
                  title="Requested principal"
                  text={`${formatINR(currentApp.amount * 100000)} exposure over ${currentApp.term / 12} yrs`}
                />
              </div>

              {/* Tasteful Locked Premium Section */}
              <div className="tier-locked-card" role="region" aria-label="Premium Explainable AI features">
                <div className="tier-locked-header">
                  <div className="tier-lock-icon" aria-hidden="true">
                    <Lock size={20} />
                  </div>
                  <div>
                    <div className="tier-locked-title">Unlock Full Explainable AI Assessment</div>
                    <div className="tier-locked-subtitle">
                      Guest reports provide introductory scores. Create a free account to access
                      individual TreeSHAP feature attributions, portfolio comparisons, and audited model drivers.
                    </div>
                  </div>
                </div>

                <div className="tier-unlock-features">
                  <div className="tier-feature-item">
                    <CheckCircle2 size={15} />
                    <span>Exact SHAP feature contribution percentages</span>
                  </div>
                  <div className="tier-feature-item">
                    <TrendingUp size={15} />
                    <span>Directional positive & negative impact bars</span>
                  </div>
                  <div className="tier-feature-item">
                    <BarChart3 size={15} />
                    <span>Portfolio baseline vs assessed probability</span>
                  </div>
                  <div className="tier-feature-item">
                    <Compass size={15} />
                    <span>Key Model Driver & plain-English narrative</span>
                  </div>
                  <div className="tier-feature-item">
                    <Layers size={15} />
                    <span>Qualitative high/moderate impact tiers</span>
                  </div>
                  <div className="tier-feature-item">
                    <Printer size={15} />
                    <span>Institutional A4 PDF evaluation export</span>
                  </div>
                </div>

                <div className="tier-unlock-actions">
                  <button
                    type="button"
                    className="tier-cta-primary"
                    onClick={handleRegisterClick}
                  >
                    <UserPlus size={16} />
                    Create Free Account to Unlock
                    <ArrowRight size={15} />
                  </button>
                  <div className="tier-cta-login">
                    Already registered?{' '}
                    <button type="button" onClick={handleLoginClick}>
                      Sign in here
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="card summary">
          <CardHead title="Application summary" subtitle="Details of submitted profile" />
          <SummaryRow label="Reference ID" value={currentApp.id} />
          {currentApp.approvalProbability !== undefined && (
            <SummaryRow label="Approval probability" value={`${(currentApp.approvalProbability * 100).toFixed(1)}%`} />
          )}
          {!isGuest && explanation && (
            <SummaryRow
              label="Portfolio baseline"
              value={`${(explanation.base_probability * 100).toFixed(1)}%`}
            />
          )}
          <SummaryRow
            label="Assessed risk tier"
            value={`${currentApp.risk} risk`}
          />
          {currentApp.modelVersion && (
            <SummaryRow label="Model version" value={`v${currentApp.modelVersion}`} />
          )}
          <SummaryRow label="Loan amount" value={formatINR(currentApp.amount * 100000)} />
          <SummaryRow label="Household income" value={`${formatINR(currentApp.income)} / mo`} />
          <SummaryRow label="Term" value={`${currentApp.term / 12} years (${currentApp.term} months)`} />
          <SummaryRow label="Property zone" value={currentApp.zone} />
          <SummaryRow label="Education" value={currentApp.education} />
        </div>
      </div>

      <div className="result-actions">
        {isGuest ? (
          <button
            type="button"
            className="secondary"
            onClick={handleRegisterClick}
            title="Create an account to print or download PDF assessment reports"
          >
            <Lock size={15} />
            Print assessment (Locked)
          </button>
        ) : (
          <button
            type="button"
            className="secondary"
            onClick={() => window.print()}
            disabled={upgrading}
            title="Print or save PDF assessment"
          >
            <Printer size={16} />
            Print assessment
          </button>
        )}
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

    {/* Dedicated Institutional A4 Print Document Portal (Available for Authenticated Users) */}
    {!isGuest && <ApplicationPrintReportPortal app={currentApp} />}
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
