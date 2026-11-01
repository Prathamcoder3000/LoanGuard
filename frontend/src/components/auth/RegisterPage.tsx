import { useState, type FormEvent } from 'react'
import {
  Shield,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Lock,
  Mail,
  User,
  Sun,
  Moon,
  ArrowLeft,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import type { Page } from '../../types'
import { Logo } from '../common/Logo'

interface RegisterPageProps {
  onNavigateRoute: (route: 'landing' | 'login' | 'register' | 'app') => void
  go: (page: Page) => void
  dark: boolean
  setDark: (val: boolean | ((prev: boolean) => boolean)) => void
  hasPendingResult?: boolean
}

export function RegisterPage({
  onNavigateRoute,
  go,
  dark,
  setDark,
  hasPendingResult = false,
}: RegisterPageProps) {
  const { register } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!fullName.trim() || !email.trim() || !password) {
      setError('All fields are required.')
      return
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await register(email, fullName, password)
      onNavigateRoute('app')
      if (hasPendingResult) {
        go('result')
      } else {
        go('dashboard')
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message)
      } else {
        setError('Failed to create account. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col justify-between">
      {/* Top bar */}
      <header className="flex h-16 items-center justify-between px-6 border-b border-[var(--line)] bg-[var(--surface)]">
        <button
          onClick={() => onNavigateRoute('landing')}
          className="inline-flex items-center gap-2.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <Logo variant="icon" size="xs" dark={dark} />
          <span>Back to LoanGuard</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setDark((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--line)] text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label="Toggle theme"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main split content */}
      <div className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Registration Form */}
          <div className="lg:col-span-6 max-w-md mx-auto w-full">
            <div className="rounded-2xl border border-[var(--line-strong)] bg-[var(--surface)] p-8 shadow-sm">
              <div className="mb-6">
                <Logo variant="horizontal" size="lg" dark={dark} className="mb-4" />
                <h1 className="text-xl font-bold tracking-tight text-[var(--text)]">
                  Create Underwriter Account
                </h1>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Register to access underwriting tools
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 flex items-start gap-3 rounded-lg border border-[var(--declined-border)] bg-[var(--declined-bg)] p-3 text-xs text-[var(--declined)] leading-relaxed"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-xs font-semibold text-[var(--text)] uppercase tracking-wider mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <input
                      id="reg-fullname"
                      type="text"
                      autoComplete="name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Swarangi Savekar"
                      className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] transition-colors focus:border-[var(--focus)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)]"
                    />
                    <User className="absolute right-3.5 top-3 h-4 w-4 text-[var(--muted)] pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-semibold text-[var(--text)] uppercase tracking-wider mb-1.5"
                  >
                    Work Email
                  </label>
                  <div className="relative">
                    <input
                      id="reg-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="underwriter@financial.com"
                      className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] transition-colors focus:border-[var(--focus)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)]"
                    />
                    <Mail className="absolute right-3.5 top-3 h-4 w-4 text-[var(--muted)] pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-semibold text-[var(--text)] uppercase tracking-wider mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] transition-colors focus:border-[var(--focus)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)] pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-[var(--muted)] hover:text-[var(--text)] p-0.5"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <span className="text-[11px] text-[var(--muted)] mt-1 block">
                    Must be at least 8 characters long.
                  </span>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="block text-xs font-semibold text-[var(--text)] uppercase tracking-wider mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="reg-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder-[var(--muted)] transition-colors focus:border-[var(--focus)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-text)] shadow-xs transition-all hover:bg-[var(--primary-hover)] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] cursor-pointer"
                >
                  {loading ? (
                    <span className="flex items-center gap-2">
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"></span>
                      <span>Creating underwriter account...</span>
                    </span>
                  ) : (
                    <span>Create Account</span>
                  )}
                </button>
              </form>

              <div className="mt-6 border-t border-[var(--line)] pt-4 text-center">
                <p className="text-xs text-[var(--text-secondary)]">
                  Already registered?{' '}
                  <button
                    onClick={() => onNavigateRoute('login')}
                    className="font-semibold text-[var(--text)] hover:underline"
                  >
                    Sign in here
                  </button>
                </p>
              </div>
            </div>
          </div>

          {/* Right: Security & Governance Info */}
          <div className="hidden lg:block lg:col-span-6 pl-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] p-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)]">
                <Lock className="h-3.5 w-3.5 text-[var(--approved)]" />
                <span>Security Assurance</span>
              </div>

              <h2 className="mt-4 text-2xl font-bold tracking-tight text-[var(--text)]">
                Role-based Underwriting Access
              </h2>

              <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                Accounts are registered directly into the persistent SQLite security database with
                FIPS-compliant cryptographic hashing.
              </p>

              <div className="mt-6 space-y-3.5 text-xs text-[var(--text-secondary)]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span>Unique 16-byte cryptographic salt generated via os.urandom</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span>600,000 PBKDF2 iterations (OWASP compliant) protecting credentials against offline cracking</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[var(--approved)] shrink-0 mt-0.5" />
                  <span>HttpOnly session cookies defend against cross-site scripting token theft</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="py-4 border-t border-[var(--line)] text-center text-xs text-[var(--muted)] bg-[var(--surface)]">
        © 2026 LoanGuard | Developed by Prathamesh Shelar, Swarangi Savekar &amp; Ketaki Patil | Academic Machine Learning Project
      </footer>
    </div>
  )
}
