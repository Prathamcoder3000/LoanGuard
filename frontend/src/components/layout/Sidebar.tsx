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
}

export function Sidebar({ page, go, mobileOpen, setMobileOpen, userName = 'Arjun Sharma' }: SidebarProps) {
  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'LG'

  return (
    <>
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <ShieldCheck size={22} />
          </div>
          <span>LoanGuard</span>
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
            <strong>Demo mode</strong>
            <span>Local prediction service</span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div>
            <strong>{userName}</strong>
            <span>Guest session</span>
          </div>
        </div>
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
