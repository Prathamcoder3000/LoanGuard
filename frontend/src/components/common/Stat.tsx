import type { ReactNode } from 'react'

type StatProps = {
  icon: ReactNode
  label: string
  value: string
  note: string
  tone?: 'blue' | 'green' | 'red' | string
}

export function Stat({ icon, label, value, note, tone = 'blue' }: StatProps) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div>
        <span className="stat-label">{label}</span>
        <strong className="stat-value">{value}</strong>
        <small>{note}</small>
      </div>
    </div>
  )
}
