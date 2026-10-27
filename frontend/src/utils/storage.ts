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
    approvalProbability: 0.88,
    rejectionProbability: 0.12,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Favorable underwriting criteria.',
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
    approvalProbability: 0.64,
    rejectionProbability: 0.36,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Moderate underwriting indicators.',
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
    approvalProbability: 0.15,
    rejectionProbability: 0.85,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Elevated risk tier due to credit history.',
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
    approvalProbability: 0.82,
    rejectionProbability: 0.18,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Favorable debt-to-income profile.',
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
    approvalProbability: 0.22,
    rejectionProbability: 0.78,
    modelVersion: '1.0.0',
    message: 'Illustrative demo assessment: Insufficient credit consistency.',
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
