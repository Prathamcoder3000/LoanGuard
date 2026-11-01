import { useState, useEffect } from 'react'

export type LogoVariant = 'horizontal' | 'icon' | 'full'
export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export interface LogoProps {
  /**
   * Logo presentation style:
   * - 'horizontal': Standard shield + wordmark + tagline (default)
   * - 'icon': Compact shield badge (for mobile, favicons, square badges)
   * - 'full': Complete brand lockup
   */
  variant?: LogoVariant
  /**
   * Responsive standard sizing
   */
  size?: LogoSize
  /**
   * Explicit theme override. If omitted, automatically tracks `.dark` on documentElement
   */
  dark?: boolean
  /**
   * Additional Tailwind or CSS classes
   */
  className?: string
  /**
   * Image alt text for screen readers
   */
  alt?: string
  /**
   * Optional click handler (e.g. navigate to home/dashboard)
   */
  onClick?: () => void
}

const SIZE_CLASSES: Record<LogoVariant, Record<LogoSize, string>> = {
  horizontal: {
    xs: 'h-5 max-w-[110px]',
    sm: 'h-7 max-w-[150px]',
    md: 'h-8 sm:h-9 max-w-[190px]',
    lg: 'h-10 sm:h-11 max-w-[240px]',
    xl: 'h-12 sm:h-14 max-w-[300px]',
  },
  icon: {
    xs: 'h-5 w-5',
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
    xl: 'h-14 w-14',
  },
  full: {
    xs: 'h-6 max-w-[130px]',
    sm: 'h-8 max-w-[180px]',
    md: 'h-10 sm:h-12 max-w-[240px]',
    lg: 'h-14 sm:h-16 max-w-[320px]',
    xl: 'h-18 sm:h-20 max-w-[400px]',
  },
}

// Module-level image preloading cache to ensure instant zero-latency theme switching
let preloaded = false
function preloadBrandAssets() {
  if (preloaded || typeof window === 'undefined') return
  preloaded = true
  const assets = [
    '/assets/loanguard-dark.png',
    '/assets/loanguard-light.png',
    '/assets/loanguard-icon-dark.png',
    '/assets/loanguard-icon-light.png',
  ]
  assets.forEach((src) => {
    const img = new Image()
    img.src = src
  })
}

/**
 * Hook to detect active theme from document element class list
 * Automatically updates when .dark is toggled on <html>
 */
function useActiveTheme(propDark?: boolean): boolean {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof propDark === 'boolean') return propDark
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark')
    }
    return false
  })

  useEffect(() => {
    preloadBrandAssets()
  }, [])

  useEffect(() => {
    if (typeof propDark === 'boolean') {
      setIsDark(propDark)
      return
    }

    if (typeof document === 'undefined') return

    const checkDark = () => {
      setIsDark(document.documentElement.classList.contains('dark'))
    }

    checkDark()

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === 'attributes' && m.attributeName === 'class') {
          checkDark()
        }
      }
    })

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [propDark])

  return isDark
}

/**
 * Reusable, theme-aware LoanGuard Logo Component
 * - Renders approved dark and light theme assets
 * - Switches instantly on theme toggle without page reload
 * - Enforces correct aspect ratios and eliminates visual distortion
 */
export function Logo({
  variant = 'horizontal',
  size = 'md',
  dark: propDark,
  className = '',
  alt = 'LoanGuard – Loan Approval Prediction Platform',
  onClick,
}: LogoProps) {
  const isDark = useActiveTheme(propDark)

  // Map variant and theme to the exact approved assets in /assets/
  let src: string
  if (variant === 'icon') {
    src = isDark ? '/assets/loanguard-icon-dark.png' : '/assets/loanguard-icon-light.png'
  } else if (variant === 'full') {
    src = isDark ? '/assets/loanguard-full-dark.png' : '/assets/loanguard-full-light.png'
  } else {
    // Standard horizontal logo: loanguard-dark.png in dark mode, loanguard-light.png in light mode
    src = isDark ? '/assets/loanguard-dark.png' : '/assets/loanguard-light.png'
  }

  const sizeClass = SIZE_CLASSES[variant]?.[size] || SIZE_CLASSES.horizontal.md

  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      onClick={onClick}
      className={`inline-block object-contain select-none shrink-0 transition-opacity duration-150 ${sizeClass} ${onClick ? 'cursor-pointer hover:opacity-90' : ''} ${className}`}
      style={{
        aspectRatio: variant === 'icon' ? '1 / 1' : '646 / 152',
      }}
    />
  )
}

export default Logo
