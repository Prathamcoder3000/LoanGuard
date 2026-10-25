/**
 * Financial Calculation and Formatting Utilities for LoanGuard
 */

export const FINANCIAL_BOUNDS = {
  MIN_MONTHLY_INCOME: 1000,
  MAX_MONTHLY_INCOME: 10000000, // ₹1 Crore / month
  MIN_COAPPLICANT_INCOME: 0,
  MAX_COAPPLICANT_INCOME: 10000000, // ₹1 Crore / month
  MIN_LOAN_AMOUNT_LAKH: 1,
  MAX_LOAN_AMOUNT_LAKH: 1000, // ₹10 Crore (1,000 Lakh)
  DEFAULT_TERM_MONTHS: 360,
} as const

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

/**
 * Format any numeric value as Indian Rupee currency (e.g. ₹50,000, ₹1,25,000).
 * Handles NaN, non-finite, null, and undefined values safely.
 */
export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return '₹0'
  }
  return inrFormatter.format(amount)
}

/**
 * Parses user input string or number into a clean, finite numeric value.
 * Safely strips commas, spaces, currency symbols, and validates finiteness.
 */
export function parseFinancialNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0
  }
  // Remove commas, rupee signs, extra spaces
  const sanitized = value.replace(/[₹,\s]/g, '').trim()
  if (!sanitized) {
    return 0
  }
  const parsed = Number(sanitized)
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Combines applicant and co-applicant income using strict numeric addition.
 * Prevents accidental string concatenation bugs (e.g., "44888" + "888888" -> "44888888888").
 */
export function calculateHouseholdIncome(
  applicantIncome: string | number | null | undefined,
  coApplicantIncome: string | number | null | undefined,
): number {
  const primary = parseFinancialNumber(applicantIncome)
  const secondary = parseFinancialNumber(coApplicantIncome)
  return primary + secondary
}

/**
 * Calculates a rough principal-only monthly installment estimate.
 * @param loanAmountLakh Requested loan amount in Lakhs
 * @param termMonths Term in months
 */
export function calculateEstimatedEMI(loanAmountLakh: number | string, termMonths: number | string): number {
  const amountLakh = parseFinancialNumber(loanAmountLakh)
  const term = parseFinancialNumber(termMonths) || FINANCIAL_BOUNDS.DEFAULT_TERM_MONTHS
  if (term <= 0 || amountLakh <= 0) return 0
  return (amountLakh * 100000) / term
}
