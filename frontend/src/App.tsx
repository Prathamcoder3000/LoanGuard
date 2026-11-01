import { useEffect, useState } from 'react'
import type { Application, Page } from './types'
import { STORAGE_KEYS } from './utils/storage'
import {
  clearApplications,
  fetchApplications,
  saveApplication,
} from './services/applicationService'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { Dashboard } from './components/dashboard/Dashboard'
import { Prediction } from './components/prediction/Prediction'
import { Result } from './components/result/Result'
import { HistoryPage } from './components/history/HistoryPage'
import { Insights } from './components/insights/Insights'
import { SettingsPage } from './components/settings/SettingsPage'
import { LandingPage } from './components/landing/LandingPage'
import { LoginPage } from './components/auth/LoginPage'
import { RegisterPage } from './components/auth/RegisterPage'
import { AuthProvider, useAuth } from './context/AuthContext'
import { Logo } from './components/common/Logo'

type RoutePath = 'landing' | 'login' | 'register' | 'app'

function getInitialRoute(): RoutePath {
  try {
    const path = window.location.pathname.toLowerCase()
    if (path === '/login') return 'login'
    if (path === '/register') return 'register'
    if (path === '/app' || path.startsWith('/app/')) return 'app'
    return 'landing'
  } catch {
    return 'landing'
  }
}

function AppInner() {
  const { user, isAuthenticated, loading: authLoading, logout } = useAuth()
  const [route, setRoute] = useState<RoutePath>(getInitialRoute)
  const [page, setPage] = useState<Page>('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark'
    } catch {
      return false
    }
  })
  const [apps, setApps] = useState<Application[]>([])
  const [appsLoading, setAppsLoading] = useState<boolean>(true)
  const [last, setLast] = useState<Application | null>(null)

  // Fetch applications whenever authentication status or user ID changes
  useEffect(() => {
    if (authLoading) return

    let isMounted = true
    setAppsLoading(true)
    setApps([])

    fetchApplications(isAuthenticated)
      .then((data) => {
        if (isMounted) {
          setApps(data)
          setAppsLoading(false)
        }
      })
      .catch((err) => {
        console.error('LoanGuard: Failed to load applications:', err)
        if (isMounted) {
          setApps([])
          setAppsLoading(false)
        }
      })

    return () => {
      isMounted = false
    }
  }, [authLoading, isAuthenticated, user?.id])

  // Listen to browser popstate (back/forward navigation)
  useEffect(() => {
    const handlePopState = () => {
      setRoute(getInitialRoute())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Sync theme with DOM and localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, dark ? 'dark' : 'light')
    } catch {
      // Storage unavailable or disabled
    }
  }, [dark])

  const navigateRoute = (nextRoute: RoutePath) => {
    setRoute(nextRoute)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })

    try {
      let targetPath = '/'
      if (nextRoute === 'login') targetPath = '/login'
      else if (nextRoute === 'register') targetPath = '/register'
      else if (nextRoute === 'app') targetPath = '/app'

      if (window.location.pathname !== targetPath) {
        window.history.pushState(null, '', targetPath)
      }
    } catch {
      // History API fallback
    }
  }

  const go = (next: Page) => {
    setPage(next)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNewPrediction = async (newApp: Application) => {
    try {
      const persisted = await saveApplication(newApp, isAuthenticated)
      setApps((prev) => [persisted, ...prev])
      setLast(persisted)
    } catch {
      setApps((prev) => [newApp, ...prev])
      setLast(newApp)
    }
    go('result')
  }

  const handleClearHistory = async () => {
    await clearApplications(isAuthenticated)
    setApps([])
    setLast(null)
  }

  const handleSignOut = async () => {
    setApps([])
    setLast(null)
    await logout()
    navigateRoute('login')
  }

  const effectiveUserName = user?.full_name || 'Arjun Sharma'
  const effectiveUserRole = user?.role ? `${user.role.charAt(0).toUpperCase() + user.role.slice(1)}` : 'Underwriter'

  // If already authenticated and visiting login or register, automatically navigate to app dashboard or active result
  useEffect(() => {
    if (!authLoading && isAuthenticated && (route === 'login' || route === 'register')) {
      navigateRoute('app')
      if (last) {
        setPage('result')
      }
    }
  }, [authLoading, isAuthenticated, route, last])

  // Prevent flashing guest/demo data while the session is resolving on refresh
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[var(--bg)] flex flex-col items-center justify-center text-[var(--muted)]">
        <div
          className="w-9 h-9 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin mb-4"
          role="status"
          aria-label="Restoring session"
        />
        <p className="text-sm font-medium tracking-wide">Restoring session...</p>
      </div>
    )
  }

  // Render Public / Auth pages if not on '/app'
  if (route === 'landing') {
    return (
      <LandingPage
        go={go}
        onNavigateRoute={navigateRoute}
        dark={dark}
        setDark={setDark}
        isAuthenticated={isAuthenticated}
        userName={effectiveUserName}
      />
    )
  }

  if (route === 'login') {
    return (
      <LoginPage
        onNavigateRoute={navigateRoute}
        go={go}
        dark={dark}
        setDark={setDark}
        hasPendingResult={!!last}
      />
    )
  }

  if (route === 'register') {
    return (
      <RegisterPage
        onNavigateRoute={navigateRoute}
        go={go}
        dark={dark}
        setDark={setDark}
        hasPendingResult={!!last}
      />
    )
  }

  // Dashboard content renderer
  const renderContent = () => {
    if (appsLoading && (page === 'dashboard' || page === 'history' || page === 'insights')) {
      return (
        <div className="flex flex-col items-center justify-center py-24 text-[var(--muted)]">
          <Logo variant="horizontal" size="md" dark={dark} className="mb-4 opacity-90" />
          <div
            className="w-8 h-8 border-2 border-[var(--primary)] border-t-transparent rounded-full animate-spin mb-3"
            role="status"
            aria-label="Loading application records"
          />
          <p className="text-sm font-medium">Loading portfolio records...</p>
        </div>
      )
    }

    switch (page) {
      case 'dashboard':
        return <Dashboard apps={apps} go={go} userName={effectiveUserName} />
      case 'prediction':
        return <Prediction onResult={handleNewPrediction} />
      case 'result':
        return last ? (
          <Result
            app={last}
            go={go}
            onNavigateRoute={navigateRoute}
            onUpdateApp={(updated) => {
              setLast(updated)
              setApps((prev) => [updated, ...prev.filter((a) => a.id !== updated.id)])
            }}
          />
        ) : (
          <Dashboard apps={apps} go={go} userName={effectiveUserName} />
        )
      case 'history':
        return <HistoryPage apps={apps} />
      case 'insights':
        return <Insights apps={apps} />
      case 'settings':
        return (
          <SettingsPage
            dark={dark}
            setDark={setDark}
            userName={effectiveUserName}
            setUserName={() => {}}
            clear={handleClearHistory}
          />
        )
      default:
        return <Dashboard apps={apps} go={go} userName={effectiveUserName} />
    }
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Sidebar
        page={page}
        go={go}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        userName={effectiveUserName}
        userRole={effectiveUserRole}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
        onGoLanding={() => navigateRoute('landing')}
        dark={dark}
      />

      <main id="main-content">
        <Topbar
          page={page}
          dark={dark}
          setDark={setDark}
          mobileOpen={mobileOpen}
          setMobileOpen={setMobileOpen}
          userName={effectiveUserName}
          userRole={effectiveUserRole}
          isAuthenticated={isAuthenticated}
          onSignOut={handleSignOut}
          onGoLanding={() => navigateRoute('landing')}
        />
        <div className="content">{renderContent()}</div>
        <footer className="py-6 px-8 border-t border-[var(--line)] text-center text-xs text-[var(--muted)]">
          © 2026 LoanGuard | Developed by Prathamesh Shelar, Swarangi Savekar &amp; Ketaki Patil | Academic Machine Learning Project
        </footer>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  )
}
