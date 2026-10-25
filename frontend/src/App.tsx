import { useEffect, useState } from 'react'
import type { Application, Page } from './types'
import {
  clearStoredApplications,
  getStoredApplications,
  setStoredApplications,
  STORAGE_KEYS,
} from './utils/storage'
import { Sidebar } from './components/layout/Sidebar'
import { Topbar } from './components/layout/Topbar'
import { Dashboard } from './components/dashboard/Dashboard'
import { Prediction } from './components/prediction/Prediction'
import { Result } from './components/result/Result'
import { HistoryPage } from './components/history/HistoryPage'
import { Insights } from './components/insights/Insights'
import { SettingsPage } from './components/settings/SettingsPage'

export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) === 'dark'
    } catch {
      return false
    }
  })
  const [userName, setUserName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.USER_NAME) || 'Arjun Sharma'
    } catch {
      return 'Arjun Sharma'
    }
  })
  const [apps, setApps] = useState<Application[]>(() => getStoredApplications())
  const [last, setLast] = useState<Application | null>(null)

  // Sync theme with DOM and localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    try {
      localStorage.setItem(STORAGE_KEYS.THEME, dark ? 'dark' : 'light')
    } catch {
      // Storage unavailable or disabled
    }
  }, [dark])

  // Sync applications state to localStorage
  useEffect(() => {
    setStoredApplications(apps)
  }, [apps])

  const go = (next: Page) => {
    setPage(next)
    setMobileOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNewPrediction = (newApp: Application) => {
    setApps((prev) => [newApp, ...prev])
    setLast(newApp)
    go('result')
  }

  const handleClearHistory = () => {
    clearStoredApplications()
    setApps([])
    setLast(null)
  }

  const renderContent = () => {
    switch (page) {
      case 'dashboard':
        return <Dashboard apps={apps} go={go} userName={userName} />
      case 'prediction':
        return <Prediction onResult={handleNewPrediction} />
      case 'result':
        return last ? <Result app={last} go={go} /> : <Dashboard apps={apps} go={go} userName={userName} />
      case 'history':
        return <HistoryPage apps={apps} />
      case 'insights':
        return <Insights apps={apps} />
      case 'settings':
        return (
          <SettingsPage
            dark={dark}
            setDark={setDark}
            userName={userName}
            setUserName={setUserName}
            clear={handleClearHistory}
          />
        )
      default:
        return <Dashboard apps={apps} go={go} userName={userName} />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        page={page}
        go={go}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
        userName={userName}
      />

      <main>
        <Topbar
          page={page}
          dark={dark}
          setDark={setDark}
          setMobileOpen={setMobileOpen}
          userName={userName}
        />
        <div className="content">{renderContent()}</div>
      </main>
    </div>
  )
}
