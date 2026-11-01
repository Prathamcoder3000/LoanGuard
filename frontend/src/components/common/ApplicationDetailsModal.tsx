import { useEffect, useState } from 'react'
import type { Application } from '../../types'
import {
  X,
  CheckCircle2,
  AlertCircle,
  FileText,
  ShieldCheck,
  MapPin,
  GraduationCap,
  Wallet,
  TrendingUp,
  TrendingDown,
  Calendar,
  Sparkles,
  Info,
  Printer,
  Copy,
  Check,
  Clock,
  Layers,
  Scale,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react'
import { formatINR } from '../../utils/finance'
import { Logo } from './Logo'
import { ApplicationPrintReportPortal } from './ApplicationPrintReport'

export interface ApplicationDetailsModalProps {
  app: Application
  onClose: () => void
  dark?: boolean
}

export function ApplicationDetailsModal({ app, onClose, dark }: ApplicationDetailsModalProps) {
  const [copied, setCopied] = useState(false)

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  // Prevent background body scrolling when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = originalOverflow
    }
  }, [])

  const copyReferenceId = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(app.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const isApproved = app.outcome === 'Approved'
  const probability = app.approvalProbability !== undefined ? app.approvalProbability : app.score / 100
  const probabilityPct = (probability * 100).toFixed(1)
  const explanation = app.explanation
  const drivers = explanation?.top_drivers || []

  // Calculate maximum absolute contribution for diverging bar scale bounds
  const maxContributionMagnitude = Math.max(
    ...drivers.map((d) => Math.abs(d.contribution)),
    0.15,
  )

  // Identify strongest drivers
  const positiveDrivers = drivers.filter((d) => d.contribution > 0).sort((a, b) => b.contribution - a.contribution)
  const negativeDrivers = drivers.filter((d) => d.contribution < 0).sort((a, b) => a.contribution - b.contribution)
  const strongestPositive = positiveDrivers[0]
  const strongestNegative = negativeDrivers[0]

  // Financial calculations
  const totalLoanRupees = app.amount * 100000
  const monthlyPrincipal = app.term > 0 ? Math.round(totalLoanRupees / app.term) : 0
  const dtiPercent = app.income > 0 ? ((monthlyPrincipal / app.income) * 100).toFixed(1) : '0.0'

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-slate-950/75 backdrop-blur-xs transition-opacity duration-200 print:hidden"
        onMouseDown={(e) => {
          if (e.currentTarget === e.target) onClose()
        }}
        role="presentation"
      >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F9FC] dark:bg-[#101827] text-[#172B3A] dark:text-[#F1F5F9] shadow-2xl overflow-hidden transition-all duration-200"
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-details-title"
      >
        {/* ======================================================== */}
        {/* 1. STICKY MODAL HEADER                                  */}
        {/* ======================================================== */}
        <header className="sticky top-0 z-20 px-5 sm:px-7 py-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#101827]/95 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Logo variant="icon" size="sm" dark={dark} />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 id="app-details-title" className="text-base sm:text-lg font-bold tracking-tight text-[#172B3A] dark:text-[#F1F5F9]">
                  Application Details
                </h2>
                <button
                  type="button"
                  onClick={copyReferenceId}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-mono font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-[#1B293B] dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
                  title="Click to copy Reference ID"
                >
                  <span>{app.id}</span>
                  {copied ? <Check className="w-3 h-3 text-[#087F75] dark:text-[#39BFAE]" /> : <Copy className="w-3 h-3 text-slate-400" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                Underwriting Record • Evaluated on {new Date(app.date).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700/80 text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-[#1B293B] transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#087F75] dark:focus:ring-[#39BFAE]"
              aria-label="Close application details panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* ======================================================== */}
        {/* 2. SCROLLABLE ANALYTICS BODY                             */}
        {/* ======================================================== */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-7 py-6 space-y-6">
          {/* ====================================================== */}
          {/* A. APPLICATION SUMMARY: PROMINENT ML RESULT SECTION   */}
          {/* ====================================================== */}
          <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-5 sm:p-6 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <span className="flex h-2.5 w-2.5 rounded-full bg-[#087F75] dark:bg-[#39BFAE] animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Machine Learning Assessment Result
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700/60">
                  <Layers className="w-3.5 h-3.5 text-[#087F75] dark:text-[#39BFAE]" />
                  <span>Model {app.modelVersion ? `v${app.modelVersion}` : 'v1.0.0 (Random Forest)'}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700/60">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(app.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </span>
              </div>
            </div>

            {/* Core 3-Metric Hero Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-5">
              {/* 1. Outcome Indicator */}
              <div className={`rounded-xl p-4 sm:p-5 border transition-all ${
                isApproved
                  ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/50 dark:bg-emerald-950/20'
                  : 'border-red-200 dark:border-red-900/60 bg-red-50/50 dark:bg-red-950/20'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Final Decision
                  </span>
                  <div className={`flex h-7 w-7 items-center justify-center rounded-full ${
                    isApproved
                      ? 'bg-emerald-500 text-white dark:bg-[#39BFAE] dark:text-slate-950'
                      : 'bg-red-500 text-white'
                  }`}>
                    {isApproved ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  </div>
                </div>

                <div className="mt-3">
                  <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${
                    isApproved ? 'text-emerald-700 dark:text-[#39BFAE]' : 'text-red-600 dark:text-red-400'
                  }`}>
                    {app.outcome}
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 font-medium">
                    {isApproved ? 'Institutional criteria satisfied' : 'Threshold criteria unmet'}
                  </p>
                </div>
              </div>

              {/* 2. Approval Probability with Dual-Meter Visualization */}
              <div className="rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Approval Probability
                  </span>
                  <span className="text-xs font-mono font-bold text-[#087F75] dark:text-[#39BFAE]">
                    Calibrated
                  </span>
                </div>

                <div className="mt-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172B3A] dark:text-[#F1F5F9]">
                      {probabilityPct}%
                    </span>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      confidence
                    </span>
                  </div>

                  {/* Probability Progress Track with Threshold Marker */}
                  <div className="mt-3">
                    <div className="relative h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isApproved ? 'bg-[#087F75] dark:bg-[#39BFAE]' : 'bg-red-500 dark:bg-red-400'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, probability * 100))}%` }}
                      />
                      {/* 50% Threshold Tick */}
                      <div
                        className="absolute top-0 bottom-0 w-0.5 bg-slate-400 dark:bg-slate-500 z-10"
                        style={{ left: '50%' }}
                        title="Decision Cutoff (50%)"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                      <span>0%</span>
                      <span className="font-semibold text-slate-600 dark:text-slate-300">Cutoff: 50%</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3. Assessed Score & Risk Tier */}
              <div className="rounded-xl p-4 sm:p-5 border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/40">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                    Assessed Score
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    app.risk === 'Low'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-[#39BFAE]'
                      : app.risk === 'High'
                      ? 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-300'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                  }`}>
                    {app.risk} Risk
                  </span>
                </div>

                <div className="mt-3">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#172B3A] dark:text-[#F1F5F9]">
                      {app.score}
                    </span>
                    <span className="text-sm font-semibold text-slate-400">/ 100</span>
                  </div>

                  <div className="mt-3">
                    <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          app.risk === 'Low'
                            ? 'bg-[#087F75] dark:bg-[#39BFAE]'
                            : app.risk === 'High'
                            ? 'bg-red-500 dark:bg-red-400'
                            : 'bg-amber-500 dark:bg-amber-400'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(0, app.score))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
                      <span>Subprime</span>
                      <span>Moderate</span>
                      <span>Prime Tier</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Decision note callout if present */}
            {app.message && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700/60 flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300">
                <Info className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{app.message}</span>
              </div>
            )}
          </section>

          {/* ====================================================== */}
          {/* B. FINANCIAL OVERVIEW                                  */}
          {/* ====================================================== */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Financial Parameters & Debt Capacity
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Estimated DTI: <strong className="text-[#172B3A] dark:text-[#F1F5F9]">{dtiPercent}%</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Requested Loan Amount */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4.5 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087F75]/10 dark:bg-[#39BFAE]/15 text-[#087F75] dark:text-[#39BFAE]">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                      Requested Loan Amount
                    </span>
                    <strong className="text-lg sm:text-xl font-bold text-[#172B3A] dark:text-[#F1F5F9] block tracking-tight">
                      {formatINR(totalLoanRupees)}
                    </strong>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Principal Value</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">₹{app.amount} Lakhs</span>
                </div>
              </div>

              {/* Household Monthly Income */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4.5 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087F75]/10 dark:bg-[#39BFAE]/15 text-[#087F75] dark:text-[#39BFAE]">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                      Household Monthly Income
                    </span>
                    <strong className="text-lg sm:text-xl font-bold text-[#172B3A] dark:text-[#F1F5F9] block tracking-tight">
                      {formatINR(app.income)}
                    </strong>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Annualized Capacity</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{formatINR(app.income * 12)}/yr</span>
                </div>
              </div>

              {/* Loan Tenure */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4.5 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#087F75]/10 dark:bg-[#39BFAE]/15 text-[#087F75] dark:text-[#39BFAE]">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 block">
                      Repayment Tenure
                    </span>
                    <strong className="text-lg sm:text-xl font-bold text-[#172B3A] dark:text-[#F1F5F9] block tracking-tight">
                      {app.term / 12} Years
                    </strong>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Total Installments</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{app.term} Months</span>
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================== */}
          {/* C. APPLICATION PROFILE                                 */}
          {/* ====================================================== */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Application Profile & Verification Status
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
              {/* Reference ID */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <FileText className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Reference ID</span>
                </div>
                <div className="text-sm font-bold font-mono text-[#172B3A] dark:text-[#F1F5F9] truncate">
                  {app.id}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Verified system record
                </div>
              </div>

              {/* Credit History */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <ShieldCheck className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Credit History</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-[#172B3A] dark:text-[#F1F5F9]">
                    {app.credit}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {app.credit?.toLowerCase().includes('good') || app.credit?.includes('1.0')
                    ? 'Prime repayment record'
                    : 'Adverse credit history'}
                </div>
              </div>

              {/* Property Area */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <MapPin className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Property Area</span>
                </div>
                <div className="text-sm font-bold text-[#172B3A] dark:text-[#F1F5F9]">
                  {app.zone || 'Semi-Urban'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Collateral location zone
                </div>
              </div>

              {/* Education */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-4 shadow-xs">
                <div className="flex items-center gap-2 text-slate-400 mb-2">
                  <GraduationCap className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Education</span>
                </div>
                <div className="text-sm font-bold text-[#172B3A] dark:text-[#F1F5F9]">
                  {app.education || 'Graduate'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Socio-demographic tier
                </div>
              </div>
            </div>
          </section>

          {/* ====================================================== */}
          {/* D. EXPLAINABLE AI SECTION (SHAP ATTRIBUTION)           */}
          {/* ====================================================== */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Explainable AI Decision Attribution (TreeSHAP)
                </h3>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 hidden sm:inline">
                Sum of SHAP + Baseline = Assessed Output
              </span>
            </div>

            {explanation ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-5 sm:p-6 shadow-xs space-y-6">
                {/* 1. Portfolio Baseline Card Displayed Separately */}
                <div className="rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50 dark:bg-slate-900/60 p-4.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 block">
                        Portfolio Population Baseline
                      </span>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        Expected prior probability before evaluating this applicant&apos;s specific attributes.
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Baseline Rate</span>
                        <strong className="text-xl sm:text-2xl font-bold font-mono text-slate-800 dark:text-slate-100">
                          {(explanation.base_probability * 100).toFixed(1)}%
                        </strong>
                      </div>
                      <div className="h-8 w-px bg-slate-300 dark:bg-slate-700" />
                      <div className="text-right">
                        <span className="text-xs text-slate-400 block">Assessed Output</span>
                        <strong className={`text-xl sm:text-2xl font-bold font-mono ${
                          isApproved ? 'text-[#087F75] dark:text-[#39BFAE]' : 'text-red-600 dark:text-red-400'
                        }`}>
                          {probabilityPct}%
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Concise Explanation of Strongest Contributing Factors */}
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/40 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE]" />
                    <span>Decision Rationale & Primary Drivers Summary</span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {explanation.summary}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                    {strongestPositive && (
                      <div className="flex items-start gap-2 p-2.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/40">
                        <ArrowUpRight className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE] shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-emerald-900 dark:text-[#39BFAE] block font-semibold">
                            Primary Positive Driver: {strongestPositive.feature} (+{(strongestPositive.contribution * 100).toFixed(1)}%)
                          </strong>
                          <span className="text-slate-600 dark:text-slate-400 text-[11px] leading-tight block mt-0.5">
                            {strongestPositive.description}
                          </span>
                        </div>
                      </div>
                    )}

                    {strongestNegative && (
                      <div className="flex items-start gap-2 p-2.5 rounded-lg bg-red-50/70 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/40">
                        <ArrowDownRight className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                        <div>
                          <strong className="text-red-900 dark:text-red-300 block font-semibold">
                            Primary Restraint Driver: {strongestNegative.feature} ({(strongestNegative.contribution * 100).toFixed(1)}%)
                          </strong>
                          <span className="text-slate-600 dark:text-slate-400 text-[11px] leading-tight block mt-0.5">
                            {strongestNegative.description}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 3. Horizontal Diverging Bar Chart */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800 pb-2">
                    <span className="w-1/3 sm:w-1/4">Feature & Input</span>
                    <div className="flex-1 text-center flex items-center justify-between px-3">
                      <span className="text-red-600 dark:text-red-400 text-[11px]">← Unfavorable Contribution</span>
                      <span className="text-slate-400 text-[11px] font-mono">0.0 (Baseline)</span>
                      <span className="text-[#087F75] dark:text-[#39BFAE] text-[11px]">Favorable Contribution →</span>
                    </div>
                    <span className="w-20 text-right">SHAP Value</span>
                  </div>

                  <div className="space-y-3.5">
                    {drivers.map((driver) => {
                      const isPositive = driver.contribution >= 0
                      const contribPct = (driver.contribution * 100).toFixed(1)
                      const signedValStr = `${driver.contribution >= 0 ? '+' : ''}${contribPct}%`
                      const barWidthPercent = Math.min(
                        100,
                        Math.max(6, (Math.abs(driver.contribution) / maxContributionMagnitude) * 100),
                      )

                      return (
                        <div
                          key={driver.feature}
                          className="group rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30 p-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                            {/* Feature Title & Input Display */}
                            <div className="w-full sm:w-1/4 shrink-0">
                              <div className="font-semibold text-xs text-[#172B3A] dark:text-[#F1F5F9] truncate">
                                {driver.feature}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                  {driver.value_display}
                                </span>
                                <span className={`px-1.5 py-0.2 rounded text-[9px] font-medium ${
                                  driver.impact_level === 'High'
                                    ? 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                                    : 'text-slate-400'
                                }`}>
                                  {driver.impact_level}
                                </span>
                              </div>
                            </div>

                            {/* Center Diverging Bar Track */}
                            <div className="flex-1 relative flex items-center h-7 bg-slate-100 dark:bg-slate-950/60 rounded-lg p-1 overflow-hidden">
                              {/* Exact Center 0-Axis Line */}
                              <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-slate-300 dark:bg-slate-700 z-10 -translate-x-1/2" />

                              {/* Negative Half (Left: extends right-to-left) */}
                              <div className="w-1/2 h-full flex items-center justify-end pr-0.5">
                                {!isPositive && (
                                  <div
                                    className="h-4.5 rounded-l-md bg-red-500 dark:bg-red-500/90 transition-all duration-300 flex items-center justify-start pl-1.5 shadow-xs"
                                    style={{ width: `${barWidthPercent}%` }}
                                  >
                                    <span className="text-[9px] font-bold text-white tracking-wider truncate">
                                      {signedValStr}
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Positive Half (Right: extends left-to-right) */}
                              <div className="w-1/2 h-full flex items-center justify-start pl-0.5">
                                {isPositive && (
                                  <div
                                    className="h-4.5 rounded-r-md bg-[#087F75] dark:bg-[#39BFAE] transition-all duration-300 flex items-center justify-end pr-1.5 shadow-xs"
                                    style={{ width: `${barWidthPercent}%` }}
                                  >
                                    <span className="text-[9px] font-bold text-white dark:text-slate-950 tracking-wider truncate">
                                      {signedValStr}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Exact SHAP Value Badge */}
                            <div className="w-full sm:w-20 text-right shrink-0">
                              <span
                                className={`inline-block font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                                  isPositive
                                    ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-[#39BFAE]'
                                    : 'bg-red-50 text-red-800 dark:bg-red-950/60 dark:text-red-400'
                                }`}
                              >
                                {signedValStr}
                              </span>
                            </div>
                          </div>

                          {/* Plain-English Feature Rationale */}
                          {driver.description && (
                            <div className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 pl-0 sm:pl-1 leading-relaxed border-t border-slate-100 dark:border-slate-800/60 pt-1.5">
                              {driver.description}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>

                {/* Responsible AI Disclaimer */}
                <div className="rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 p-3.5 flex items-start gap-2.5 text-xs text-slate-500 dark:text-slate-400">
                  <Info className="w-4 h-4 text-[#087F75] dark:text-[#39BFAE] shrink-0 mt-0.5" />
                  <div className="leading-relaxed">
                    <strong>Responsible AI &amp; Statistical Attribution Notice: </strong>
                    {explanation.causal_disclaimer ||
                      'SHAP feature attributions reflect learned patterns from historical institutional loan decisions and indicate relative feature influence on this specific prediction. Human underwriter review is mandatory.'}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-white dark:bg-[#1B293B] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                <Info className="w-5 h-5 mx-auto mb-2 text-slate-400" />
                <p className="font-semibold text-slate-700 dark:text-slate-200">
                  Legacy / Baseline Evaluation Record
                </p>
                <p className="mt-1 max-w-md mx-auto">
                  Detailed TreeSHAP local feature attribution was introduced in v1.0.0. To inspect full horizontal diverging attribution bars, generate a prediction using the current ML pipeline.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* ======================================================== */}
        {/* 3. STICKY MODAL FOOTER                                   */}
        {/* ======================================================== */}
        <footer className="sticky bottom-0 z-20 px-5 sm:px-7 py-3.5 border-t border-slate-200 dark:border-slate-800/80 bg-white/95 dark:bg-[#101827]/95 backdrop-blur-md flex items-center justify-between">
          <div className="text-xs text-slate-500 dark:text-slate-400 hidden sm:flex items-center gap-2">
            <span>LoanGuard Underwriting Intelligence</span>
            <span>•</span>
            <span className="font-mono">{app.id}</span>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              title="Print or Export PDF"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Assessment</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center px-5 py-2 rounded-lg bg-[#087F75] hover:bg-[#06655D] dark:bg-[#39BFAE] dark:hover:bg-[#2EA898] text-white dark:text-slate-950 text-xs font-bold transition-colors shadow-xs"
            >
              Close Details
            </button>
          </div>
        </footer>
      </div>
    </div>

    {/* Dedicated Institutional A4 Print Document Portal */}
    <ApplicationPrintReportPortal app={app} />
  </>
  )
}

export default ApplicationDetailsModal
