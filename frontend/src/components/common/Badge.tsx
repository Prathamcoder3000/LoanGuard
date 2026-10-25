import type { Outcome, RiskTier } from '../../types'

type BadgeProps = {
  outcome?: Outcome
  text?: string
  tone?: 'green' | 'red' | 'amber' | string
}

export function Badge({ outcome, text, tone }: BadgeProps) {
  const resolvedTone = tone || (outcome === 'Approved' ? 'green' : 'red')
  return (
    <span className={`badge ${resolvedTone}`}>
      <i />
      {text || outcome}
    </span>
  )
}
