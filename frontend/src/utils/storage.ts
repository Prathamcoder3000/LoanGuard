import type { Application } from '../types'

export const STORAGE_KEYS = {
  GUEST_APPLICATIONS: 'loanguard_guest_applications',
  LEGACY_APPLICATIONS: 'loanguard-applications',
  THEME: 'loanguard-theme',
  USER_NAME: 'loanguard-name',
  CURRENCY: 'loanguard-currency',
} as const

export type SupportedCurrency = 'INR' | 'USD' | 'EUR' | 'GBP'

export interface CurrencyOption {
  code: SupportedCurrency
  symbol: string
  label: string
}

export const DEFAULT_CURRENCY: SupportedCurrency = 'INR'

export const SUPPORTED_CURRENCIES: readonly CurrencyOption[] = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (INR — ₹)' },
  { code: 'USD', symbol: '$', label: 'US Dollar (USD — $)' },
  { code: 'EUR', symbol: '€', label: 'Euro (EUR — €)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (GBP — £)' },
] as const

/**
 * Validates whether a value is one of the supported currency codes.
 */
export function isValidCurrency(val: unknown): val is SupportedCurrency {
  return typeof val === 'string' && ['INR', 'USD', 'EUR', 'GBP'].includes(val)
}

/**
 * Retrieves the stored currency preference.
 * Defaults safely to INR if the stored value is missing, empty, or invalid.
 */
export function getSavedCurrency(): SupportedCurrency {
  try {
    const saved = localStorage.getItem(STORAGE_KEYS.CURRENCY)
    if (isValidCurrency(saved)) {
      return saved
    }
    return DEFAULT_CURRENCY
  } catch {
    return DEFAULT_CURRENCY
  }
}

/**
 * Persists the validated currency preference to browser localStorage.
 */
export function setSavedCurrency(currency: SupportedCurrency): boolean {
  try {
    if (!isValidCurrency(currency)) {
      return false
    }
    localStorage.setItem(STORAGE_KEYS.CURRENCY, currency)
    return true
  } catch (err) {
    console.error('LoanGuard: Failed to write currency preference to localStorage', err)
    return false
  }
}

/**
 * Initial illustrative sample loan applications provided exclusively for the Guest / Demo experience.
 * These records are strictly confined to guest mode and are NEVER seeded into newly registered
 * or authenticated user accounts.
 */
export const INITIAL_DEMO_APPLICATIONS: Application[] = [
  {
    id: 'DEMO-LG-4821',
    date: '2026-10-25T10:30:00.000Z',
    amount: 25.0,
    income: 100000,
    applicantIncome: 75000,
    coApplicantIncome: 25000,
    outcome: 'Approved',
    risk: 'Low',
    score: 88,
    zone: 'Semi-Urban',
    education: 'Graduate',
    credit: 'Good',
    term: 360,
    gender: 'Male',
    married: 'Yes',
    dependents: '0',
    selfEmployed: 'No',
    approvalProbability: 0.88,
    rejectionProbability: 0.12,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Favorable underwriting criteria.',
    explanation: {
      base_probability: 0.682,
      summary: 'Approval is primarily propelled by prime credit history (+18.2%) and substantial household cash flow (+7.6%), offset marginally by requested principal size (-4.4%).',
      causal_disclaimer: 'SHAP local attribution reflects learned associations from historical training data, showing relative probability adjustments from the baseline.',
      top_drivers: [
        {
          feature: 'Credit History',
          value_display: 'Good (1.0)',
          contribution: 0.182,
          direction: 'favorable',
          impact_level: 'High',
          description: 'Clean credit repayment history provides strong institutional clearance (+18.2%).',
        },
        {
          feature: 'Household Income',
          value_display: '₹1,00,000 / mo',
          contribution: 0.076,
          direction: 'favorable',
          impact_level: 'Moderate',
          description: 'High debt servicing capacity comfortably covers projected principal installments (+7.6%).',
        },
        {
          feature: 'Property Area',
          value_display: 'Semi-Urban',
          contribution: 0.034,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Semi-urban collateral zone historically correlates with favorable recovery metrics (+3.4%).',
        },
        {
          feature: 'Loan Amount',
          value_display: '₹25.0 Lakhs',
          contribution: -0.044,
          direction: 'unfavorable',
          impact_level: 'Low',
          description: 'Requested capital is moderately elevated, creating slight downward adjustment (-4.4%).',
        },
        {
          feature: 'Repayment Tenure',
          value_display: '360 Months',
          contribution: -0.02,
          direction: 'unfavorable',
          impact_level: 'Low',
          description: 'Extended 30-year amortization period slightly increases long-term exposure (-2.0%).',
        },
      ],
    },
  },
  {
    id: 'DEMO-LG-4818',
    date: '2026-10-24T14:15:00.000Z',
    amount: 18.5,
    income: 60000,
    applicantIncome: 60000,
    coApplicantIncome: 0,
    outcome: 'Approved',
    risk: 'Moderate',
    score: 64,
    zone: 'Urban',
    education: 'Graduate',
    credit: 'Good',
    term: 360,
    gender: 'Female',
    married: 'No',
    dependents: '1',
    selfEmployed: 'Yes',
    approvalProbability: 0.64,
    rejectionProbability: 0.36,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Moderate underwriting indicators.',
    explanation: {
      base_probability: 0.682,
      summary: 'Clean credit track record (+15.4%) and moderate loan size (+3.2%) support approval, balanced by single-applicant income concentration (-5.8%).',
      causal_disclaimer: 'SHAP local attribution reflects learned associations from historical training data, showing relative probability adjustments from the baseline.',
      top_drivers: [
        {
          feature: 'Credit History',
          value_display: 'Good (1.0)',
          contribution: 0.154,
          direction: 'favorable',
          impact_level: 'High',
          description: 'Satisfactory repayment record significantly enhances approval likelihood (+15.4%).',
        },
        {
          feature: 'Loan Amount',
          value_display: '₹18.5 Lakhs',
          contribution: 0.032,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Moderate principal request fits well within standard retail parameters (+3.2%).',
        },
        {
          feature: 'Household Income',
          value_display: '₹60,000 / mo',
          contribution: -0.058,
          direction: 'unfavorable',
          impact_level: 'Moderate',
          description: 'Single-earner household income introduces slight concentration risk (-5.8%).',
        },
        {
          feature: 'Property Area',
          value_display: 'Urban',
          contribution: -0.03,
          direction: 'unfavorable',
          impact_level: 'Low',
          description: 'Urban territory carries slight competitive haircut in this historical segment (-3.0%).',
        },
      ],
    },
  },
  {
    id: 'DEMO-LG-4795',
    date: '2026-10-23T11:00:00.000Z',
    amount: 45.0,
    income: 42000,
    applicantIncome: 42000,
    coApplicantIncome: 0,
    outcome: 'Not approved',
    risk: 'High',
    score: 28,
    zone: 'Rural',
    education: 'Not graduate',
    credit: 'Poor',
    term: 180,
    gender: 'Male',
    married: 'Yes',
    dependents: '2',
    selfEmployed: 'No',
    approvalProbability: 0.15,
    rejectionProbability: 0.85,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Elevated risk tier due to credit history.',
    explanation: {
      base_probability: 0.682,
      summary: 'Application declined due to adverse prior credit history (-34.6%) compounded by heavy requested principal (-12.8%) relative to monthly cash flow.',
      causal_disclaimer: 'SHAP local attribution reflects learned associations from historical training data, showing relative probability adjustments from the baseline.',
      top_drivers: [
        {
          feature: 'Credit History',
          value_display: 'Poor / Adverse (0.0)',
          contribution: -0.346,
          direction: 'unfavorable',
          impact_level: 'High',
          description: 'Prior default or delinquency record heavily depresses approval probability (-34.6%).',
        },
        {
          feature: 'Loan Amount',
          value_display: '₹45.0 Lakhs',
          contribution: -0.128,
          direction: 'unfavorable',
          impact_level: 'High',
          description: 'Substantial loan principal request exceeds normal debt-servicing multiples (-12.8%).',
        },
        {
          feature: 'Household Income',
          value_display: '₹42,000 / mo',
          contribution: -0.068,
          direction: 'unfavorable',
          impact_level: 'Moderate',
          description: 'Monthly income level provides insufficient buffer for high monthly EMI obligations (-6.8%).',
        },
        {
          feature: 'Repayment Tenure',
          value_display: '180 Months',
          contribution: 0.024,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Shorter 15-year tenure reduces lender exposure duration (+2.4%).',
        },
      ],
    },
  },
  {
    id: 'DEMO-LG-4780',
    date: '2026-10-22T09:45:00.000Z',
    amount: 12.0,
    income: 55000,
    applicantIncome: 35000,
    coApplicantIncome: 20000,
    outcome: 'Approved',
    risk: 'Low',
    score: 82,
    zone: 'Semi-Urban',
    education: 'Graduate',
    credit: 'Good',
    term: 240,
    gender: 'Female',
    married: 'Yes',
    dependents: '0',
    selfEmployed: 'No',
    approvalProbability: 0.82,
    rejectionProbability: 0.18,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Favorable debt-to-income profile.',
    explanation: {
      base_probability: 0.682,
      summary: 'Approved with high confidence due to pristine credit performance (+16.8%), modest capital requirement (+6.4%), and co-applicant diversified cash flow (+4.2%).',
      causal_disclaimer: 'SHAP local attribution reflects learned associations from historical training data, showing relative probability adjustments from the baseline.',
      top_drivers: [
        {
          feature: 'Credit History',
          value_display: 'Good (1.0)',
          contribution: 0.168,
          direction: 'favorable',
          impact_level: 'High',
          description: 'Consistent on-time credit history anchors institutional confidence (+16.8%).',
        },
        {
          feature: 'Loan Amount',
          value_display: '₹12.0 Lakhs',
          contribution: 0.064,
          direction: 'favorable',
          impact_level: 'Moderate',
          description: 'Conservative loan amount request ensures low-risk exposure (+6.4%).',
        },
        {
          feature: 'Co-Applicant Income',
          value_display: '₹20,000 / mo',
          contribution: 0.042,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Dual-income household reduces individual repayment vulnerability (+4.2%).',
        },
        {
          feature: 'Property Area',
          value_display: 'Semi-Urban',
          contribution: 0.028,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Semi-urban property classification aligns with historical clearance norms (+2.8%).',
        },
      ],
    },
  },
  {
    id: 'DEMO-LG-4762',
    date: '2026-10-20T16:20:00.000Z',
    amount: 32.0,
    income: 38000,
    applicantIncome: 38000,
    coApplicantIncome: 0,
    outcome: 'Not approved',
    risk: 'High',
    score: 32,
    zone: 'Urban',
    education: 'Graduate',
    credit: 'Poor',
    term: 360,
    gender: 'Male',
    married: 'No',
    dependents: '0',
    selfEmployed: 'Yes',
    approvalProbability: 0.22,
    rejectionProbability: 0.78,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Insufficient credit consistency.',
    explanation: {
      base_probability: 0.682,
      summary: 'Adverse credit history (-31.2%) combined with high debt-to-income multiple (-9.4%) resulted in prediction decline.',
      causal_disclaimer: 'SHAP local attribution reflects learned associations from historical training data, showing relative probability adjustments from the baseline.',
      top_drivers: [
        {
          feature: 'Credit History',
          value_display: 'Poor / Adverse (0.0)',
          contribution: -0.312,
          direction: 'unfavorable',
          impact_level: 'High',
          description: 'Adverse credit track record prevents automatic policy clearance (-31.2%).',
        },
        {
          feature: 'Loan Amount',
          value_display: '₹32.0 Lakhs',
          contribution: -0.094,
          direction: 'unfavorable',
          impact_level: 'Moderate',
          description: 'Loan amount exceeds conservative leverage ratio for applicant income (-9.4%).',
        },
        {
          feature: 'Household Income',
          value_display: '₹38,000 / mo',
          contribution: -0.052,
          direction: 'unfavorable',
          impact_level: 'Low',
          description: 'Household cash flow offers narrow margin above estimated living expenses (-5.2%).',
        },
        {
          feature: 'Applicant Education',
          value_display: 'Graduate',
          contribution: 0.016,
          direction: 'favorable',
          impact_level: 'Low',
          description: 'Graduate credential slightly offsets baseline socio-demographic risk (+1.6%).',
        },
      ],
    },
  },
]

/**
 * Safely retrieve guest loan applications from browser localStorage.
 * Falls back to INITIAL_DEMO_APPLICATIONS if guest storage has not yet been initialized.
 * Does NOT access or expose authenticated user records.
 */
export function getGuestApplications(): Application[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GUEST_APPLICATIONS)
    if (raw === null) {
      // Check for legacy storage to preserve guest records if upgrading
      const legacy = localStorage.getItem(STORAGE_KEYS.LEGACY_APPLICATIONS)
      if (legacy) {
        try {
          const parsedLegacy = JSON.parse(legacy)
          if (Array.isArray(parsedLegacy) && parsedLegacy.length > 0) {
            localStorage.setItem(STORAGE_KEYS.GUEST_APPLICATIONS, legacy)
            localStorage.removeItem(STORAGE_KEYS.LEGACY_APPLICATIONS)
            return parsedLegacy.filter(
              (item) => item && typeof item.id === 'string' && typeof item.outcome === 'string',
            )
          }
        } catch {
          // ignore parsing error
        }
      }
      // Initialize with demo applications for guest showcase
      return [...INITIAL_DEMO_APPLICATIONS]
    }

    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item) => item && typeof item.id === 'string' && typeof item.outcome === 'string',
    )
  } catch (err) {
    console.warn('LoanGuard: Failed to parse guest applications from localStorage', err)
    return [...INITIAL_DEMO_APPLICATIONS]
  }
}

/**
 * Safely saves guest loan applications strictly to the guest localStorage key.
 */
export function setGuestApplications(apps: Application[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GUEST_APPLICATIONS, JSON.stringify(apps))
  } catch (err) {
    console.error('LoanGuard: Could not write guest applications to localStorage', err)
  }
}

/**
 * Clear guest applications from localStorage and resets to an empty list.
 */
export function clearGuestApplications(): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GUEST_APPLICATIONS, JSON.stringify([]))
  } catch (err) {
    console.error('LoanGuard: Could not clear guest applications from localStorage', err)
  }
}

/**
 * Backward compatibility helpers aliased to guest storage.
 */
export function getStoredApplications(): Application[] {
  return getGuestApplications()
}

export function setStoredApplications(apps: Application[]): void {
  setGuestApplications(apps)
}

export function clearStoredApplications(): void {
  clearGuestApplications()
}

/**
 * Generates a unique, collision-resistant application reference ID.
 */
export function generateApplicationId(): string {
  const timeSlice = Date.now().toString().slice(-6)
  const randomSuffix = Math.floor(Math.random() * 900 + 100)
  return `LG-${timeSlice}-${randomSuffix}`
}
