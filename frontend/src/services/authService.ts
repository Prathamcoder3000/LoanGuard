/**
 * LoanGuard — Authentication API Client Service (Phase 9)
 * ======================================================
 * Manages user registration, credential authentication, session checking,
 * and sign-out with HttpOnly cookie support and credentials inclusion.
 */

import { API_BASE_URL } from './predictionService'

export interface UserProfile {
  id: number
  email: string
  full_name: string
  role: string
  created_at?: string
  session_token?: string
}

export interface AuthResponse {
  success: boolean
  user?: UserProfile
  message: string
  session_token?: string
}

const SESSION_TOKEN_STORAGE_KEY = 'loanguard_session_token'
let inMemoryToken: string | null = null

export function getSavedSessionToken(): string | null {
  if (inMemoryToken) return inMemoryToken
  try {
    if (typeof sessionStorage !== 'undefined') {
      return sessionStorage.getItem(SESSION_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Session storage not available
  }
  return null
}

export function setSavedSessionToken(token: string | null): void {
  inMemoryToken = token
  try {
    if (typeof sessionStorage !== 'undefined') {
      if (token) {
        sessionStorage.setItem(SESSION_TOKEN_STORAGE_KEY, token)
      } else {
        sessionStorage.removeItem(SESSION_TOKEN_STORAGE_KEY)
      }
    }
  } catch {
    // Session storage not available
  }
}

/**
 * Builds standard request headers with Authorization Bearer token if present.
 */
function getAuthHeaders(): HeadersInit {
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
 * Registers a new underwriter account.
 */
export async function registerAccount(
  email: string,
  fullName: string,
  password: string,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include', // Enables HttpOnly cookie transmission
    body: JSON.stringify({
      email: email.trim(),
      full_name: fullName.trim(),
      password,
    }),
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Registration failed.')
  }

  if (data.session_token) {
    setSavedSessionToken(data.session_token)
  }

  return data
}

/**
 * Authenticates an existing user account.
 */
export async function loginAccount(
  email: string,
  password: string,
): Promise<AuthResponse> {
  const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      email: email.trim(),
      password,
    }),
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.detail || data.message || 'Invalid email or password.')
  }

  if (data.session_token) {
    setSavedSessionToken(data.session_token)
  }

  return data
}

/**
 * Retrieves the currently authenticated user profile via session verification.
 */
export async function fetchCurrentUser(): Promise<UserProfile | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
      method: 'GET',
      headers: getAuthHeaders(),
      credentials: 'include',
    })

    if (!res.ok) {
      if (res.status === 401) {
        setSavedSessionToken(null)
      }
      return null
    }

    const user: UserProfile = await res.json()
    if (user.session_token) {
      setSavedSessionToken(user.session_token)
    }
    return user
  } catch {
    return null
  }
}

/**
 * Revokes the active session on the backend server and clears client session storage.
 */
export async function logoutAccount(): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/api/auth/logout`, {
      method: 'POST',
      headers: getAuthHeaders(),
      credentials: 'include',
    })
  } catch {
    // Continue clearing local state regardless of network response
  } finally {
    setSavedSessionToken(null)
  }
}
