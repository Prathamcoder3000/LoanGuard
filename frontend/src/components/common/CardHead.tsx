import type { ReactNode } from 'react'

type CardHeadProps = {
  title: string
  subtitle?: string
  action?: ReactNode
}

export function CardHead({ title, subtitle, action }: CardHeadProps) {
  return (
    <div className="card-head">
      <div>
        <h3>{title}</h3>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
