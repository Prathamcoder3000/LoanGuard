import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import type { Application } from '../../types'
import { formatINR } from '../../utils/finance'
import { Check, X, Shield, FileText, Info } from 'lucide-react'

export interface ApplicationPrintReportProps {
  app: Application
}

/**
 * ApplicationPrintReport
 *
 * Dedicated, institutional-quality A4 print report component for loan assessments.
 * Rendered exclusively during browser print (window.print()) or PDF export.
 * Follows strict financial underwriting reporting aesthetics:
 * - Pure white background (#FFFFFF)
 * - Navy typography (#172B3A)
 * - Teal brand accents (#087F75)
 * - Light subtle borders (#E2E8F0)
 * - Tabular figures & exact SHAP attribution values
 * - A4 portrait layout with break-inside avoidance
 */
export function ApplicationPrintReport({ app }: ApplicationPrintReportProps) {
  const isApproved = app.outcome === 'Approved'
  const probability =
    app.approvalProbability !== undefined
      ? app.approvalProbability
      : app.score / 100
  const probabilityPct = (probability * 100).toFixed(1)
  const explanation = app.explanation
  const drivers = explanation?.top_drivers || []

  // Total loan in Rupees (app.amount is in Lakhs)
  const totalLoanRupees = Math.round(app.amount * 100000)

  // Principal EMI estimate
  const estimatedEMI =
    app.term > 0 ? Math.round(totalLoanRupees / app.term) : 0

  // Estimated Debt-to-Income (DTI)
  const dtiPercent =
    app.income > 0 ? ((estimatedEMI / app.income) * 100).toFixed(1) : '—'

  // Formatted Evaluation Date
  const evalDate = new Date(app.date).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  // Current Print Timestamp
  const printTimestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  // Max contribution magnitude for proportional visual diverging bar length
  const maxContributionMagnitude = Math.max(
    ...drivers.map((d) => Math.abs(d.contribution)),
    0.15,
  )

  // Strongest drivers for executive summary
  const positiveDrivers = drivers
    .filter((d) => d.contribution > 0)
    .sort((a, b) => b.contribution - a.contribution)
  const negativeDrivers = drivers
    .filter((d) => d.contribution < 0)
    .sort((a, b) => a.contribution - b.contribution)

  // Normalized profile values with fallback
  const creditDisplay =
    app.credit === 'Good' || app.credit === '1.0' || app.credit === '1'
      ? 'Meets Guidelines (Score 1.0)'
      : 'Deficient / Past Defaults (Score 0.0)'

  const genderDisplay = app.gender || 'Not specified'
  const marriedDisplay = app.married || 'Not specified'
  const dependentsDisplay =
    app.dependents !== undefined && app.dependents !== ''
      ? `${app.dependents}`
      : 'Not specified'
  const selfEmployedDisplay = app.selfEmployed || 'Not specified'

  return (
    <div className="loanguard-print-document font-sans text-[#172B3A] bg-white w-full max-w-[210mm] mx-auto p-0 leading-normal">
      {/* ======================================================== */}
      {/* PAGE 1: HEADER, EXECUTIVE ASSESSMENT, PROFILE, FINANCIALS */}
      {/* ======================================================== */}
      <div className="print-page-1 flex flex-col justify-between min-h-[275mm] pb-4">
        <div>
          {/* ======================================================== */}
          {/* A. INSTITUTIONAL REPORT HEADER                           */}
          {/* ======================================================== */}
          <header className="border-b-2 border-[#172B3A] pb-4 mb-5">
            <div className="flex items-start justify-between">
              {/* Brand Logo & Identification */}
              <div className="flex items-center gap-3">
                <img
                  src="/assets/loanguard-light.png"
                  alt="LoanGuard Institutional Logo"
                  className="h-9 w-auto object-contain"
                  onError={(e) => {
                    // Fallback to stylized SVG shield if asset is unreachable in print context
                    e.currentTarget.style.display = 'none'
                  }}
                />
                <div>
                  <div className="text-[10px] font-bold tracking-[0.18em] uppercase text-[#087F75]">
                    LoanGuard Underwriting Intelligence
                  </div>
                  <h1 className="text-xl font-extrabold tracking-tight text-[#172B3A]">
                    Loan Approval Assessment Report
                  </h1>
                </div>
              </div>

              {/* Assessment Classification Tag */}
              <div className="text-right">
                <span className="inline-block px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase bg-[#F1F5F9] text-[#172B3A] border border-[#CBD5E1] rounded">
                  Internal Underwriting Copy
                </span>
                <div className="text-[10px] text-[#64748B] mt-1">
                  Model Engine: {app.modelVersion ? `v${app.modelVersion}` : 'v1.0.0'}
                </div>
              </div>
            </div>

            {/* Header Metadata Grid */}
            <div className="grid grid-cols-4 gap-3 mt-4 pt-3 border-t border-[#E2E8F0] text-xs">
              <div>
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Application Ref ID
                </span>
                <span className="font-mono font-bold text-[#172B3A] text-sm">
                  {app.id}
                </span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Evaluation Date & Time
                </span>
                <span className="font-medium text-[#172B3A]">{evalDate}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Report Generated
                </span>
                <span className="font-medium text-[#172B3A]">{printTimestamp}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Assessment Protocol
                </span>
                <span className="font-medium text-[#172B3A]">
                  TreeSHAP + Supervised ML
                </span>
              </div>
            </div>
          </header>

          {/* ======================================================== */}
          {/* B. EXECUTIVE ASSESSMENT SUMMARY                          */}
          {/* ======================================================== */}
          <section className="print-section mb-5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4.5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#172B3A]">
                  Executive Assessment & ML Underwriting Verdict
                </span>
              </div>
              <span className="text-[11px] text-[#64748B]">
                Decision Threshold: 50.0% Calibrated Probability
              </span>
            </div>

            {/* Verdict Pillars Grid */}
            <div className="grid grid-cols-3 gap-4 my-4">
              {/* Final Prediction Outcome */}
              <div
                className={`rounded-md p-3.5 border ${
                  isApproved
                    ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider">
                    Prediction Outcome
                  </span>
                  {isApproved ? (
                    <Check className="w-4 h-4 text-[#047857]" />
                  ) : (
                    <X className="w-4 h-4 text-[#B91C1C]" />
                  )}
                </div>
                <div className="text-2xl font-black tracking-tight mt-1">
                  {app.outcome}
                </div>
                <div className="text-[10px] mt-1 opacity-90">
                  {isApproved
                    ? 'Meets algorithmic underwriting criteria'
                    : 'Below underwriting probability threshold'}
                </div>
              </div>

              {/* Calibrated Approval Probability */}
              <div className="rounded-md p-3.5 border border-[#E2E8F0] bg-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B] block">
                  Approval Probability
                </span>
                <div className="text-2xl font-black tracking-tight text-[#172B3A] mt-1 tabular-nums">
                  {probabilityPct}%
                </div>
                <div className="text-[10px] text-[#64748B] mt-1">
                  Calibrated statistical approval estimate
                </div>
              </div>

              {/* Assessed Score & Risk Tier */}
              <div className="rounded-md p-3.5 border border-[#E2E8F0] bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    Assessed Score & Risk
                  </span>
                  <span
                    className={`text-[9px] font-bold uppercase px-1.5 py-0.5 rounded border ${
                      app.risk === 'Low'
                        ? 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]'
                        : app.risk === 'High'
                        ? 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]'
                        : 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'
                    }`}
                  >
                    {app.risk} Risk Tier
                  </span>
                </div>
                <div className="text-2xl font-black tracking-tight text-[#172B3A] mt-1 tabular-nums">
                  {app.score}{' '}
                  <span className="text-xs font-normal text-[#64748B]">/ 100</span>
                </div>
                <div className="text-[10px] text-[#64748B] mt-1">
                  Composite institutional credit rating
                </div>
              </div>
            </div>

            {/* Visual Probability Gauge with Cutoff Marker */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-[11px] mb-1 font-medium text-[#475569]">
                <span>0% Declination Risk</span>
                <span className="font-bold text-[#172B3A]">
                  50% Decision Cutoff
                </span>
                <span>100% Prime Approval</span>
              </div>
              <div className="relative h-3 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-none ${
                    isApproved ? 'bg-[#087F75]' : 'bg-[#DC2626]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(2, probability * 100))}%` }}
                />
                {/* 50% Threshold Reference Line */}
                <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#0F172A] z-10" />
              </div>
              <div className="text-[10px] text-[#64748B] mt-1.5 flex items-center justify-between">
                <span>
                  Applicant Calibrated Level:{' '}
                  <strong className="text-[#172B3A]">{probabilityPct}%</strong>
                </span>
                <span>
                  Assessment:{' '}
                  <strong className="text-[#172B3A]">
                    {probability >= 0.5 ? 'Threshold Cleared (+)' : 'Threshold Deficit (-)'}
                  </strong>
                </span>
              </div>
            </div>

            {/* Decision Narrative */}
            <div className="mt-3.5 pt-3 border-t border-[#E2E8F0] text-xs text-[#334155] leading-relaxed">
              <strong className="text-[#172B3A]">Underwriting Assessment: </strong>
              {app.message ||
                (isApproved
                  ? 'Applicant exhibits favorable credit profile characteristics consistent with institutional approval standards. Positive credit history and debt capacity support recommendation.'
                  : 'Applicant profile falls below the required threshold for automatic underwriting approval. Prior credit default history or elevated debt burden represents an elevated risk profile.')}
            </div>
          </section>

          {/* ======================================================== */}
          {/* C. APPLICANT PROFILE SPECIFICATIONS                      */}
          {/* ======================================================== */}
          <section className="print-section mb-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#172B3A] mb-2 flex items-center gap-1.5">
              <span>1. Verified Applicant Profile & Background</span>
            </h2>

            <div className="border border-[#E2E8F0] rounded-lg overflow-hidden">
              <table className="w-full text-xs text-left border-collapse">
                <tbody>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B] w-1/4">
                      Credit History Record
                    </th>
                    <td className="py-2.5 px-3.5 font-bold text-[#172B3A] w-1/4">
                      {creditDisplay}
                    </td>
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B] w-1/4">
                      Property Zone
                    </th>
                    <td className="py-2.5 px-3.5 font-bold text-[#172B3A] w-1/4">
                      {app.zone} Zone
                    </td>
                  </tr>
                  <tr className="border-b border-[#E2E8F0]">
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Educational Attainment
                    </th>
                    <td className="py-2.5 px-3.5 text-[#172B3A] font-medium">
                      {app.education}
                    </td>
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Employment Status
                    </th>
                    <td className="py-2.5 px-3.5 text-[#172B3A] font-medium">
                      {selfEmployedDisplay === 'Yes'
                        ? 'Self-Employed'
                        : selfEmployedDisplay === 'No'
                        ? 'Salaried / Professional'
                        : selfEmployedDisplay}
                    </td>
                  </tr>
                  <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Marital Status
                    </th>
                    <td className="py-2.5 px-3.5 text-[#172B3A] font-medium">
                      {marriedDisplay}
                    </td>
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Dependents Count
                    </th>
                    <td className="py-2.5 px-3.5 text-[#172B3A] font-medium">
                      {dependentsDisplay}
                    </td>
                  </tr>
                  <tr>
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Gender Classification
                    </th>
                    <td className="py-2.5 px-3.5 text-[#172B3A] font-medium">
                      {genderDisplay}
                    </td>
                    <th className="py-2.5 px-3.5 font-semibold text-[#64748B]">
                      Application Record State
                    </th>
                    <td className="py-2.5 px-3.5 text-[#087F75] font-bold">
                      Verified System Input
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* ======================================================== */}
          {/* D. FINANCIAL OVERVIEW & CAPACITY                         */}
          {/* ======================================================== */}
          <section className="print-section mb-4">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#172B3A]">
                2. Financial Parameters & Repayment Capacity
              </h2>
              <span className="text-[11px] font-semibold text-[#087F75]">
                Estimated Debt-to-Income (DTI): {dtiPercent}%
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {/* Requested Loan Amount */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Requested Principal
                </span>
                <div className="text-xl font-bold text-[#172B3A] mt-1 tabular-nums">
                  {formatINR(totalLoanRupees)}
                </div>
                <div className="text-[11px] text-[#64748B] mt-1 pt-2 border-t border-[#E2E8F0]">
                  Unit Value: ₹{app.amount} Lakhs
                </div>
              </div>

              {/* Household Monthly Income */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Household Monthly Income
                </span>
                <div className="text-xl font-bold text-[#172B3A] mt-1 tabular-nums">
                  {formatINR(app.income)}
                </div>
                <div className="text-[11px] text-[#64748B] mt-1 pt-2 border-t border-[#E2E8F0] truncate">
                  {app.applicantIncome !== undefined && app.coApplicantIncome !== undefined
                    ? `Applicant: ${formatINR(app.applicantIncome)} | Co: ${formatINR(app.coApplicantIncome)}`
                    : `Annualized: ${formatINR(app.income * 12)} / year`}
                </div>
              </div>

              {/* Loan Tenure & EMI */}
              <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                  Repayment Term & Principal EMI
                </span>
                <div className="text-xl font-bold text-[#172B3A] mt-1 tabular-nums">
                  {app.term / 12} Years
                </div>
                <div className="text-[11px] text-[#64748B] mt-1 pt-2 border-t border-[#E2E8F0]">
                  Est. Principal: {formatINR(estimatedEMI)} / mo ({app.term} mos)
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* ======================================================== */}
        {/* PAGE 1 FOOTER                                            */}
        {/* ======================================================== */}
        <footer className="pt-3 border-t border-[#CBD5E1] text-[10px] text-[#64748B] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="font-bold text-[#172B3A]">LoanGuard</span>
            <span>•</span>
            <span>Underwriting Assessment Record #{app.id}</span>
          </div>
          <div className="font-semibold text-[#172B3A]">
            Page 1 of {explanation ? '2' : '1'}
          </div>
        </footer>
      </div>

      {/* ======================================================== */}
      {/* PAGE 2: EXPLAINABLE AI, RISK & RELIABILITY, DISCLAIMERS  */}
      {/* (Rendered when TreeSHAP explanation data is present)     */}
      {/* ======================================================== */}
      {explanation && (
        <div className="print-page-2 print-page-break flex flex-col justify-between min-h-[275mm] pt-4 pb-4">
          <div>
            {/* Header Mini-Bar for Page 2 Continuity */}
            <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#E2E8F0] text-xs">
              <div className="flex items-center gap-2 font-bold text-[#172B3A]">
                <Shield className="w-4 h-4 text-[#087F75]" />
                <span>LoanGuard Underwriting Intelligence • Assessment Report</span>
              </div>
              <div className="font-mono text-[#64748B]">Ref: {app.id}</div>
            </div>

            {/* ====================================================== */}
            {/* E. EXPLAINABLE AI (TreeSHAP) SECTION                   */}
            {/* ====================================================== */}
            <section className="print-section mb-6">
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-[#172B3A]">
                  3. Explainable AI (TreeSHAP) Local Feature Attribution
                </h2>
                <div className="flex items-center gap-3 text-[11px]">
                  <span className="flex items-center gap-1 font-semibold text-[#087F75]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#087F75] inline-block" />
                    Positive (Favorable)
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-[#DC2626]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#DC2626] inline-block" />
                    Negative (Unfavorable)
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#E2E8F0] p-4 bg-[#F8FAFC]">
                {/* Baseline & Attribution Legend */}
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E2E8F0] text-xs">
                  <div>
                    <span className="text-[#64748B]">Portfolio Approval Baseline: </span>
                    <strong className="text-[#172B3A] font-bold">
                      {(explanation.base_probability * 100).toFixed(1)}%
                    </strong>
                    <span className="text-[#64748B] text-[11px] ml-1.5">
                      (Empirical training cohort approval rate)
                    </span>
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    Calculated via TreeSHAP Log-Odds Margin Decomposition
                  </div>
                </div>

                {/* Horizontal Diverging Bar Chart */}
                <div className="space-y-3.5">
                  {drivers.map((driver) => {
                    const isPositive = driver.contribution >= 0
                    const barWidth = Math.min(
                      100,
                      Math.max(
                        8,
                        Math.round(
                          (Math.abs(driver.contribution) /
                            maxContributionMagnitude) *
                            100,
                        ),
                      ),
                    )
                    const exactPct = `${isPositive ? '+' : ''}${(driver.contribution * 100).toFixed(1)}%`

                    return (
                      <div
                        key={driver.feature}
                        className="grid grid-cols-12 items-center gap-2 text-xs"
                      >
                        {/* Feature Label & Applicant Value */}
                        <div className="col-span-4 pr-2">
                          <div className="font-bold text-[#172B3A] truncate">
                            {driver.feature}
                          </div>
                          <div className="text-[10px] text-[#64748B] truncate">
                            Value: {driver.value_display}
                          </div>
                        </div>

                        {/* Diverging Bar Area (Col 5-10) with Center Axis */}
                        <div className="col-span-6 flex items-center h-5 relative bg-white border border-[#E2E8F0] rounded overflow-hidden">
                          {/* Center Baseline Axis Line */}
                          <div className="absolute top-0 bottom-0 left-1/2 w-0.5 bg-[#94A3B8] z-10" />

                          {/* Left Half: Negative Contribution Container */}
                          <div className="w-1/2 h-full flex justify-end items-center pr-0.5">
                            {!isPositive && (
                              <div
                                className="h-3.5 bg-[#DC2626] rounded-l"
                                style={{ width: `${barWidth}%` }}
                              />
                            )}
                          </div>

                          {/* Right Half: Positive Contribution Container */}
                          <div className="w-1/2 h-full flex justify-start items-center pl-0.5">
                            {isPositive && (
                              <div
                                className="h-3.5 bg-[#087F75] rounded-r"
                                style={{ width: `${barWidth}%` }}
                              />
                            )}
                          </div>
                        </div>

                        {/* Exact Signed Contribution Value (Col 11-12) */}
                        <div className="col-span-2 text-right">
                          <span
                            className={`font-mono font-bold text-xs ${
                              isPositive ? 'text-[#087F75]' : 'text-[#DC2626]'
                            }`}
                          >
                            {exactPct}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Primary Factor Narrative Summary */}
                <div className="mt-4 pt-3.5 border-t border-[#E2E8F0] text-xs text-[#334155] leading-relaxed">
                  <strong className="text-[#172B3A] block mb-1">
                    Primary Influencing Drivers:
                  </strong>
                  <p>{explanation.summary}</p>
                </div>
              </div>
            </section>

            {/* ====================================================== */}
            {/* F. RISK, RELIABILITY & FAIR LENDING GOVERNANCE         */}
            {/* ====================================================== */}
            <section className="print-section mb-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-[#172B3A] mb-2 flex items-center gap-1.5">
                <span>4. Model Governance & Reliability Disclosures</span>
              </h2>

              <div className="rounded-lg border border-[#E2E8F0] p-4 bg-[#F8FAFC] text-xs space-y-3">
                <div className="grid grid-cols-2 gap-4 pb-3 border-b border-[#E2E8F0]">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                      Pipeline Architecture
                    </span>
                    <span className="font-medium text-[#172B3A]">
                      Supervised Classification • Logistic Regression + TreeSHAP Explainability
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#64748B] block">
                      Training Cohort Basis
                    </span>
                    <span className="font-medium text-[#172B3A]">
                      Historical Underwriting Decisions (Baseline Portfolio Rate:{' '}
                      {(explanation.base_probability * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-[#475569] leading-relaxed space-y-2">
                  <p>
                    <strong className="text-[#172B3A]">Decision-Support Purpose: </strong>
                    This report is an automated statistical evaluation generated for human underwriter assistance. It does not constitute a legally binding credit decision or loan offer. Final approval requires verification of primary applicant income tax returns, salary slips, and title appraisal.
                  </p>
                  <p>
                    <strong className="text-[#172B3A]">Responsible AI Disclosure: </strong>
                    {explanation.causal_disclaimer} Model attribution scores measure mathematical association with historical approval patterns rather than guaranteed repayment probability.
                  </p>
                  <p>
                    <strong className="text-[#172B3A]">Fair Lending Compliance: </strong>
                    Evaluation criteria are restricted to verified credit history, income capacity, loan terms, and collateral property zones. Prohibited demographic factors are excluded from underwriting decision scoring.
                  </p>
                </div>
              </div>
            </section>
          </div>

          {/* ======================================================== */}
          {/* PAGE 2 FOOTER & CONFIDENTIALITY NOTICE                  */}
          {/* ======================================================== */}
          <footer className="pt-3 border-t border-[#CBD5E1] text-[10px] text-[#64748B]">
            <div className="flex items-center justify-between mb-1">
              <div className="font-bold text-[#172B3A]">
                CONFIDENTIAL CREDIT UNDERWRITING ASSESSMENT — INTERNAL USE ONLY
              </div>
              <div className="font-semibold text-[#172B3A]">Page 2 of 2</div>
            </div>
            <div className="flex items-center justify-between text-[#94A3B8]">
              <span>
                LoanGuard Underwriting Platform • Ref #{app.id} • Generated on {printTimestamp}
              </span>
              <span>Unauthorized distribution or copying prohibited</span>
            </div>
          </footer>
        </div>
      )}
    </div>
  )
}

/**
 * ApplicationPrintReportPortal
 *
 * Mounts the print report directly into document.body as a sibling to #root,
 * activates the 'print-report-active' class on document.body, and cleans up on unmount.
 */
export function ApplicationPrintReportPortal({ app }: ApplicationPrintReportProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return
    document.body.classList.add('print-report-active')
    return () => {
      document.body.classList.remove('print-report-active')
    }
  }, [])

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="loanguard-print-portal hidden print:block">
      <ApplicationPrintReport app={app} />
    </div>,
    document.body,
  )
}

export default ApplicationPrintReport
