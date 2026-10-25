import type { Application, FormData, Outcome, RiskTier } from '../types'
import { calculateHouseholdIncome, parseFinancialNumber } from '../utils/finance'

/**
 * Deterministic Client-Side Demo Prediction Service
 * 
 * NOTE: This is a transparent rules-based prototype engine for Phase 1.
 * In Phase 6, this service function will be connected to the FastAPI endpoint POST /api/predict.
 */
export function evaluateDemoLoan(f: FormData): Omit<Application, 'id' | 'date'> {
  const applicantIncome = parseFinancialNumber(f.income)
  const coApplicantIncome = parseFinancialNumber(f.coIncome)
  const income = calculateHouseholdIncome(applicantIncome, coApplicantIncome)
  const amount = parseFinancialNumber(f.amount)
  const term = parseFinancialNumber(f.term) || 360

  let score = 45

  // 1. Credit History weighting
  if (f.credit === 'Good') score += 30
  if (f.credit === 'Poor') score -= 25

  // 2. Capacity: Check if 45% of total household monthly income covers monthly principal installment
  const monthlyPrincipal = (amount * 100000) / term
  if (income * 0.45 > monthlyPrincipal) {
    score += 15
  }

  // 3. Requested loan amount adjustment (smaller loans are less risky)
  if (amount <= 25) {
    score += 8
  }

  // 4. Education factor
  if (f.education === 'Graduate') {
    score += 4
  }

  // Clamp score between 12 and 92
  score = Math.max(12, Math.min(92, score))

  const outcome: Outcome = score >= 60 ? 'Approved' : 'Not approved'
  const risk: RiskTier = score >= 75 ? 'Low' : score >= 50 ? 'Moderate' : 'High'

  return {
    amount,
    income,
    applicantIncome,
    coApplicantIncome,
    outcome,
    risk,
    score,
    zone: f.zone,
    education: f.education,
    credit: f.credit,
    term,
  }
}
