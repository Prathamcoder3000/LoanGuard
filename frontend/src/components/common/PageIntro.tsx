type PageIntroProps = {
  eyebrow: string
  title: string
  text: string
}

export function PageIntro({ eyebrow, title, text }: PageIntroProps) {
  return (
    <div className="page-intro">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  )
}
