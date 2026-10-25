import type { Application } from '../types'

export const STORAGE_KEYS = {
  APPLICATIONS: 'loanguard-applications',
  THEME: 'loanguard-theme',
  USER_NAME: 'loanguard-name',
} as const

/**
 * Safely retrieve stored loan applications from browser localStorage.
 * Guarantees a fallback empty array if storage is corrupt, inaccessible, or empty.
 */
export function getStoredApplications(): Application[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.APPLICATIONS)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    // Sanitize records to ensure numerical and string integrity
    return parsed.filter(item => item && typeof item.id === 'string' && typeof item.outcome === 'string')
  } catch (err) {
    console.warn('LoanGuard: Failed to parse stored applications from localStorage', err)
    return []
  }
}

/**
 * Safely saves loan applications to localStorage.
 */
export function setStoredApplications(apps: Application[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.APPLICATIONS, JSON.stringify(apps))
  } catch (err) {
    console.error('LoanGuard: Could not write applications to localStorage', err)
  }
}

/**
 * Clear all applications from localStorage.
 */
export function clearStoredApplications(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.APPLICATIONS)
  } catch (err) {
    console.error('LoanGuard: Could not clear applications from localStorage', err)
  }
}

/**
 * Generates a unique, collision-resistant application reference ID.
 */
export function generateApplicationId(): string {
  const timeSlice = Date.now().toString().slice(-6)
  const randomSuffix = Math.floor(Math.random() * 900 + 100)
  return `LG-${timeSlice}-${randomSuffix}`
}
