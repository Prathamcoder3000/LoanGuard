type StepProps = {
  n: string
  title: string
  text: string
}

export function Step({ n, title, text }: StepProps) {
  return (
    <div className="step">
      <span>{n}</span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
    </div>
  )
}
