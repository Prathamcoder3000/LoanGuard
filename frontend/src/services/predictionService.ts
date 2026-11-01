import type { Application, FormData, Outcome, PredictionExplanation, RiskTier } from '../types'
import { calculateHouseholdIncome, parseFinancialNumber } from '../utils/finance'

/**
 * Configurable API Base URL pointing to the FastAPI backend.
 * Uses Vite environment variable VITE_API_BASE_URL if configured.
 * In browser environments, defaults to empty string '' to leverage the same-origin
 * Vite dev proxy / production reverse proxy for reliable session cookie transmission.
 * In non-browser environments (e.g. Node test runners), defaults to http://127.0.0.1:8000.
 */
export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  (typeof window !== 'undefined' ? '' : 'http://127.0.0.1:8000')

export type BackendPredictionRequest = {
  gender: string
  married: string
  dependents: string
  education: string
  selfEmployed: string
  income: number
  coIncome: number
  amount: number
  amount_in_lakhs?: boolean
  term: number
  credit: string
  zone: string
}

import { getSavedSessionToken } from './authService'

export type BackendPredictionResponse = {
  outcome: Outcome
  approved: boolean
  approval_probability: number
  rejection_probability: number
  risk_tier: RiskTier
  score: number
  model_version: string
  message: string
  explanation?: PredictionExplanation
  tier?: 'guest' | 'authenticated'
}

export type BackendHealthResponse = {
  status: 'ok' | 'degraded' | 'error'
  model_loaded: boolean
  model_version?: string
  timestamp: string
}

export type BackendModelInfoResponse = {
  model_name: string
  model_version: string
  framework: string
  target_column: string
  feature_columns: string[]
  target_mapping: Record<string, number>
  selected_hyperparameters: Record<string, unknown>
  test_metrics_summary: {
    test_accuracy: number
    test_balanced_accuracy: number
    test_roc_auc: number
    macro_f1: number
    evaluation_sample_size: number
  }
  model_ready: boolean
}

/**
 * Formats user-submitted form data into the exact schema expected by the FastAPI backend.
 */
export function formatPredictionPayload(f: FormData): BackendPredictionRequest {
  const applicantIncome = parseFinancialNumber(f.income)
  const coApplicantIncome = parseFinancialNumber(f.coIncome)
  const amountLakh = parseFinancialNumber(f.amount)
  const termMonths = parseFinancialNumber(f.term) || 360

  return {
    gender: f.gender || 'Male',
    married: f.married,
    dependents: f.dependents,
    education: f.education,
    selfEmployed: f.selfEmployed || 'No',
    income: applicantIncome,
    coIncome: coApplicantIncome,
    amount: amountLakh,
    amount_in_lakhs: true,
    term: termMonths,
    credit: f.credit,
    zone: f.zone,
  }
}

/**
 * Checks connection and model readiness with the FastAPI backend.
 */
export async function checkBackendHealth(): Promise<BackendHealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error(`Backend healthcheck returned status ${response.status}`)
  }

  return response.json()
}

/**
 * Fetches verified model architecture and offline evaluation metrics from the FastAPI backend.
 */
export async function fetchModelInfo(): Promise<BackendModelInfoResponse> {
  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/model-info`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    })
  } catch (netErr: unknown) {
    const errorMsg = netErr instanceof Error ? netErr.message : 'Network connection failed'
    throw new Error(`Cannot connect to LoanGuard Backend API at ${API_BASE_URL}. (${errorMsg})`)
  }

  if (!response.ok) {
    let detail = `Failed to fetch model info (Status ${response.status})`
    try {
      const errJson = await response.json()
      if (errJson.detail) {
        detail = typeof errJson.detail === 'string' ? errJson.detail : JSON.stringify(errJson.detail)
      }
    } catch {
      // fallback to status code message
    }
    throw new Error(detail)
  }

  return response.json()
}

/**
 * Executes a real-time loan approval prediction by calling the FastAPI backend inference service.
 * Connects the React UI directly to the trained Random Forest machine learning pipeline.
 */
export async function predictLoan(f: FormData): Promise<Omit<Application, 'id' | 'date'>> {
  const payload = formatPredictionPayload(f)

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  const token = getSavedSessionToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      headers,
      credentials: 'include',
      body: JSON.stringify(payload),
    })
  } catch (netErr: unknown) {
    const errorMsg =
      netErr instanceof Error ? netErr.message : 'Network connection failed'
    throw new Error(
      `Cannot connect to LoanGuard Backend API at ${API_BASE_URL}. Ensure the FastAPI server is running. (${errorMsg})`,
    )
  }

  if (!response.ok) {
    let errorDetail = `Backend prediction request failed with status ${response.status}`
    try {
      const errJson = await response.json()
      if (errJson.details && Array.isArray(errJson.details)) {
        errorDetail = errJson.details.join('; ')
      } else if (errJson.message) {
        errorDetail = errJson.message
      } else if (errJson.detail) {
        errorDetail = typeof errJson.detail === 'string' ? errJson.detail : JSON.stringify(errJson.detail)
      }
    } catch {
      // Non-JSON response fallback
    }
    throw new Error(errorDetail)
  }

  const result: BackendPredictionResponse = await response.json()

  const applicantIncome = payload.income
  const coApplicantIncome = payload.coIncome
  const householdIncome = calculateHouseholdIncome(applicantIncome, coApplicantIncome)
  const amount = payload.amount
  const term = payload.term

  return {
    amount,
    income: householdIncome,
    applicantIncome,
    coApplicantIncome,
    outcome: result.outcome,
    risk: result.risk_tier,
    score: result.score,
    zone: f.zone,
    education: f.education,
    credit: f.credit,
    term,
    gender: f.gender,
    married: f.married,
    dependents: f.dependents,
    selfEmployed: f.selfEmployed,
    approvalProbability: result.approval_probability,
    rejectionProbability: result.rejection_probability,
    modelVersion: result.model_version,
    message: result.message,
    explanation: result.explanation,
    tier: result.tier,
  }
}

/**
 * Deterministic Client-Side Demo Prediction Service
 * Preserved for offline unit testing and test suites.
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
  const approvalProb = Math.round((score / 100) * 1000) / 1000

  const demoExplanation: PredictionExplanation = {
    base_probability: 0.682,
    top_drivers: [
      {
        feature: 'Credit History',
        value_display: `${f.credit} credit history`,
        contribution: f.credit === 'Good' ? 0.18 : -0.32,
        direction: f.credit === 'Good' ? 'favorable' : 'unfavorable',
        impact_level: 'High',
        description:
          f.credit === 'Good'
            ? 'Clean credit repayment history strongly reinforced approval confidence (+18.0%).'
            : 'Prior credit repayment issues significantly reduced approval likelihood (-32.0%).',
      },
      {
        feature: 'Household Income',
        value_display: `₹${income.toLocaleString('en-IN')} / month`,
        contribution: income >= 50000 ? 0.08 : -0.06,
        direction: income >= 50000 ? 'favorable' : 'unfavorable',
        impact_level: 'Moderate',
        description:
          income >= 50000
            ? 'Healthy monthly household income demonstrated strong debt servicing capacity (+8.0%).'
            : 'Household monthly income relative to living expense thresholds was constrained (-6.0%).',
      },
      {
        feature: 'Loan Amount',
        value_display: `₹${amount} Lakh`,
        contribution: amount <= 25 ? 0.04 : -0.05,
        direction: amount <= 25 ? 'favorable' : 'unfavorable',
        impact_level: 'Moderate',
        description:
          amount <= 25
            ? 'Requested loan amount was within conservative risk exposure limits (+4.0%).'
            : 'Higher principal exposure required greater cash-flow coverage (-5.0%).',
      },
      {
        feature: 'Property Location',
        value_display: `${f.zone} area`,
        contribution: f.zone === 'Semi-Urban' ? 0.03 : f.zone === 'Rural' ? -0.04 : 0.01,
        direction: f.zone === 'Semi-Urban' ? 'favorable' : f.zone === 'Rural' ? 'unfavorable' : 'neutral',
        impact_level: 'Low',
        description:
          f.zone === 'Semi-Urban'
            ? 'Semi-Urban property location historically correlates with favorable clearance (+3.0%).'
            : f.zone === 'Rural'
            ? 'Rural property area is historically subject to stricter sanction standards (-4.0%).'
            : 'Urban location aligns with standard municipal underwriting guidelines (+1.0%).',
      },
    ],
    summary:
      outcome === 'Approved'
        ? `${f.credit === 'Good' ? 'Credit History' : 'Household Income'} was the strongest positive driver, supporting the approval decision.`
        : `${f.credit === 'Poor' ? 'Credit History' : 'Loan Amount'} was the primary risk factor, lowering approval likelihood.`,
    causal_disclaimer:
      'Model explanations describe learned statistical associations in historical loan underwriting records, not direct causal impact. They show how specific factors adjusted the model\'s approval confidence relative to the baseline loan approval rate.',
  }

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
    gender: f.gender,
    married: f.married,
    dependents: f.dependents,
    selfEmployed: f.selfEmployed,
    approvalProbability: approvalProb,
    rejectionProbability: Math.round((1 - approvalProb) * 1000) / 1000,
    explanation: demoExplanation,
  }
}
