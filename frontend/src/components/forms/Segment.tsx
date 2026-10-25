import { useId } from 'react'

type SegmentProps = {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  error?: string
}

export function Segment({ label, value, onChange, options, error }: SegmentProps) {
  const legendId = useId()
  const errorId = `${legendId}-error`

  return (
    <fieldset className={`field segment-wrap ${error ? 'has-error' : ''}`} aria-labelledby={legendId}>
      <legend id={legendId}>{label}</legend>
      <div className="segment" role="radiogroup" aria-labelledby={legendId}>
        {options.map((option) => {
          const isSelected = value === option
          return (
            <button
              type="button"
              role="radio"
              aria-checked={isSelected}
              className={isSelected ? 'selected' : ''}
              onClick={() => onChange(option)}
              key={option}
            >
              {option}
            </button>
          )
        })}
      </div>
      {error && (
        <small id={errorId} role="alert">
          {error}
        </small>
      )}
    </fieldset>
  )
}
