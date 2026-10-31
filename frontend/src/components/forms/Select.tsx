import { useId } from 'react'

type SelectProps = {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  error?: string
  display?: (value: string) => string
  disabled?: boolean
  required?: boolean
}

export function Select({
  label,
  value,
  onChange,
  options,
  error,
  display,
  disabled,
  required,
}: SelectProps) {
  const selectId = useId()
  const errorId = `${selectId}-error`

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={selectId}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <select
        id={selectId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-required={required}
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
