import type { Page } from '../../types'
import { Menu, Moon, Sun } from 'lucide-react'
import { NAV_ITEMS } from './Sidebar'
import { Logo } from '../common/Logo'

type TopbarProps = {
  page: Page
  dark: boolean
  setDark: (dark: boolean) => void
  mobileOpen?: boolean
  setMobileOpen: (open: boolean) => void
  userName?: string
  userRole?: string
  isAuthenticated?: boolean
  onSignOut?: () => void
  onGoLanding?: () => void
}

export function Topbar({
  page,
  dark,
  setDark,
  mobileOpen = false,
  setMobileOpen,
  userName = 'Arjun Sharma',
  userRole = 'Underwriter',
  isAuthenticated = false,
  onSignOut,
  onGoLanding,
}: TopbarProps) {
  const currentTitle = NAV_ITEMS.find((n) => n.id === (page === 'result' ? 'prediction' : page))?.label || 'Dashboard'

  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || 'LG'

  return (
    <header className="topbar">
      <button
        className="icon menu"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={mobileOpen}
        aria-controls="app-sidebar"
      >
        <Menu />
      </button>

      <div className="flex items-center gap-2 md:hidden">
        <Logo variant="icon" size="sm" dark={dark} />
      </div>

      <div className="top-title flex items-center gap-3">
        <span>{currentTitle}</span>
        {onGoLanding && (
          <button
            onClick={onGoLanding}
            className="text-xs text-[var(--muted)] hover:text-[var(--text)] transition-colors hidden sm:inline-block font-normal"
            title="Return to Public Landing Page"
          >
            • Public Site
          </button>
        )}
      </div>

      <div className="top-actions flex items-center gap-2">
        <button
          className="theme-button"
          onClick={() => setDark(!dark)}
          aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />}
          <span>{dark ? 'Light' : 'Dark'} mode</span>
        </button>

        {isAuthenticated && onSignOut && (
          <button
            onClick={onSignOut}
            className="px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--declined)] rounded border border-[var(--line)] hover:border-[var(--declined-border)] transition-colors"
            title="Sign out of underwriting session"
          >
            Sign out
          </button>
        )}

        <div className="avatar small" title={`${userName} (${userRole})`}>
          {initials}
        </div>
      </div>
    </header>
  )
}

