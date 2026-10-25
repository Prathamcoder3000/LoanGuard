import type { ReactNode } from 'react'

type FormSectionProps = {
  icon: ReactNode
  title: string
  subtitle: string
  children: ReactNode
}

export function FormSection({ icon, title, subtitle, children }: FormSectionProps) {
  return (
    <section className="card form-section">
      <div className="section-title">
        <div>{icon}</div>
        <span>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </span>
      </div>
      <div className="fields">{children}</div>
    </section>
  )
}
