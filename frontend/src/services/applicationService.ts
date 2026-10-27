/**
 * LoanGuard — Application History Service
 * ========================================
 * Manages loan application persistence with strict data isolation:
 * - Authenticated users: applications are persisted in the backend SQLite database
 *   tied to the user's database ID.
 * - Guest users: applications are stored strictly in the guest browser localStorage key
 *   (or initialized with illustrative demo applications).
 */

import type { Application } from '../types'
import { API_BASE_URL } from './predictionService'
import { getSavedSessionToken } from './authService'
import {
  clearGuestApplications,
  getGuestApplications,
  setGuestApplications,
} from '../utils/storage'

function getRequestHeaders(): HeadersInit {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  const token = getSavedSessionToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  return headers
}

/**
 * Fetches applications for the current session.
 * If authenticated, retrieves server-side records from SQLite.
 * If guest, retrieves local guest applications.
 */
export async function fetchApplications(isAuthenticated: boolean): Promise<Application[]> {
  if (!isAuthenticated) {
    return getGuestApplications()
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/applications`, {
      method: 'GET',
      headers: getRequestHeaders(),
      credentials: 'include',
    })

    if (!res.ok) {
      if (res.status === 401) {
        // Session invalid or expired: return empty array, do NOT bleed guest data
        return []
      }
      throw new Error(`Failed to fetch applications (HTTP ${res.status})`)
    }

    const data = await res.json()
    return Array.isArray(data.applications) ? data.applications : []
  } catch (err) {
    console.warn('LoanGuard: Error fetching user applications from server', err)
    return []
  }
}

/**
 * Saves a newly evaluated loan application.
 * If authenticated, saves to SQLite via POST /api/applications.
 * If guest, saves strictly to guest localStorage.
 */
export async function saveApplication(
  app: Application,
  isAuthenticated: boolean,
): Promise<Application> {
  if (!isAuthenticated) {
    const current = getGuestApplications()
    const updated = [app, ...current]
    setGuestApplications(updated)
    return app
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/applications`, {
      method: 'POST',
      headers: getRequestHeaders(),
      credentials: 'include',
      body: JSON.stringify(app),
    })

    if (!res.ok) {
      throw new Error(`Failed to save application to server (HTTP ${res.status})`)
    }

    const data = await res.json()
    return data.application || app
  } catch (err) {
    console.error('LoanGuard: Error persisting application to server', err)
    return app
  }
}

/**
 * Clears loan applications for the current session.
 * If authenticated, deletes all applications owned by the user in SQLite.
 * If guest, clears local guest applications.
 */
export async function clearApplications(isAuthenticated: boolean): Promise<void> {
  if (!isAuthenticated) {
    clearGuestApplications()
    return
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/applications`, {
      method: 'DELETE',
      headers: getRequestHeaders(),
      credentials: 'include',
    })

    if (!res.ok) {
      throw new Error(`Failed to clear applications on server (HTTP ${res.status})`)
    }
  } catch (err) {
    console.error('LoanGuard: Error clearing applications on server', err)
  }
}
