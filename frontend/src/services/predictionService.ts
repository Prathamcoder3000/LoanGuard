import type { Application, FormData, Outcome, RiskTier } from '../types'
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

export type BackendPredictionResponse = {
  outcome: Outcome
  approved: boolean
  approval_probability: number
  rejection_probability: number
  risk_tier: RiskTier
  score: number
  model_version: string
  message: string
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

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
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
    approvalProbability: result.approval_probability,
    rejectionProbability: result.rejection_probability,
    modelVersion: result.model_version,
    message: result.message,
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
