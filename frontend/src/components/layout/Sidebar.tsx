import { useEffect, useState } from 'react'
import type { Page } from '../../types'
import {
  BarChart3,
  CircleGauge,
  History,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { checkBackendHealth } from '../../services/predictionService'
import { Logo } from '../common/Logo'

export const NAV_ITEMS = [
  { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
  { id: 'prediction' as const, label: 'New prediction', icon: CircleGauge },
  { id: 'history' as const, label: 'Application history', icon: History },
  { id: 'insights' as const, label: 'Model insights', icon: BarChart3 },
  { id: 'settings' as const, label: 'Settings', icon: Settings },
]

type SidebarProps = {
  page: Page
  go: (next: Page) => void
  mobileOpen: boolean
  setMobileOpen: (open: boolean) => void
  userName?: string
  userRole?: string
  isAuthenticated?: boolean
  onSignOut?: () => void
  onGoLanding?: () => void
  dark?: boolean
}

export function Sidebar({
  page,
  go,
  mobileOpen,
  setMobileOpen,
  userName = 'Arjun Sharma',
  userRole = 'Underwriter',
  isAuthenticated = false,
  onSignOut,
  onGoLanding,
  dark,
}: SidebarProps) {
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>('checking')
  const [modelVersion, setModelVersion] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    checkBackendHealth()
      .then((res) => {
        if (!mounted) return
        if (res.status === 'ok' && res.model_loaded) {
          setBackendStatus('connected')
          setModelVersion(res.model_version || '1.0.0')
        } else {
          setBackendStatus('offline')
        }
      })
      .catch(() => {
        if (mounted) setBackendStatus('offline')
      })
    return () => {
      mounted = false
    }
  }, [])

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'LG'

  return (
    <>
      <aside id="app-sidebar" className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand flex items-center justify-between">
          <button
            onClick={() => {
              if (onGoLanding) onGoLanding()
              else go('dashboard')
            }}
            className="flex items-center text-left focus:outline-hidden hover:opacity-90 transition-opacity bg-transparent border-0 p-0 cursor-pointer"
            title="LoanGuard Underwriting Platform"
          >
            <Logo variant="horizontal" size="md" dark={dark} />
          </button>
          <button
            className="icon mobile-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          >
            <X />
          </button>
        </div>

        <nav aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = page === item.id || (page === 'result' && item.id === 'prediction')
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={isActive ? 'active' : ''}
                aria-current={isActive ? 'page' : undefined}
              >
                <item.icon size={19} />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="demo-note">
          <ShieldCheck size={19} />
          <div>
            <strong>{backendStatus === 'connected' ? `ML Engine v${modelVersion}` : 'ML Service'}</strong>
            <span style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <i
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  backgroundColor:
                    backendStatus === 'connected'
                      ? '#10b981'
                      : backendStatus === 'checking'
                      ? '#f59e0b'
                      : '#ef4444',
                  display: 'inline-block',
                }}
              />
              {backendStatus === 'connected'
                ? 'Backend connected'
                : backendStatus === 'checking'
                ? 'Connecting…'
                : 'Offline session'}
            </span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {userName}
            </strong>
            <span style={{ fontSize: '11px', color: 'var(--muted)' }}>
              {isAuthenticated ? `${userRole} • Active` : 'Guest session'}
            </span>
          </div>
        </div>
        {onGoLanding && (
          <div style={{ padding: '0 16px 16px 16px' }}>
            <button
              onClick={onGoLanding}
              style={{
                width: '100%',
                padding: '6px 10px',
                fontSize: '11px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--line)',
                background: 'transparent',
                color: 'var(--muted)',
                cursor: 'pointer',
                textAlign: 'center',
              }}
            >
              ← Back to Public Site
            </button>
          </div>
        )}
      </aside>

      {mobileOpen && (
        <div
          className="scrim"
          onClick={() => setMobileOpen(false)}
          role="presentation"
          aria-hidden="true"
        />
      )}
    </>
  )
}
