import { useId } from 'react'

type SelectProps = {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  error?: string
  display?: (value: string) => string
}

export function Select({ label, value, onChange, options, error, display }: SelectProps) {
  const selectId = useId()
  const errorId = `${selectId}-error`

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined}
      >
        <option value="">Select an option</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {display ? display(o) : o}
          </option>
        ))}
      </select>
      {error && (
        <small id={errorId} role="alert">
          {error}
        </small>
      )}
    </div>
  )
}
