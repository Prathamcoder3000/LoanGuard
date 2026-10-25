import type { Page } from '../../types'
import { Menu, Moon, Sun } from 'lucide-react'
import { NAV_ITEMS } from './Sidebar'

type TopbarProps = {
  page: Page
  dark: boolean
  setDark: (dark: boolean) => void
  setMobileOpen: (open: boolean) => void
  userName?: string
}

export function Topbar({ page, dark, setDark, setMobileOpen, userName = 'Arjun Sharma' }: TopbarProps) {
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
      >
        <Menu />
      </button>

      <div className="top-title">{currentTitle}</div>

      <div className="top-actions">
        <button
          className="theme-button"
          onClick={() => setDark(!dark)}
          aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`}
        >
          {dark ? <Sun size={17} /> : <Moon size={17} />}
          <span>{dark ? 'Light' : 'Dark'} mode</span>
        </button>
        <div className="avatar small" title={userName}>
          {initials}
        </div>
      </div>
    </header>
  )
}
