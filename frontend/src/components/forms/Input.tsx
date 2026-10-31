import { useId } from 'react'

type InputProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  placeholder: string
  prefix?: string
  suffix?: string
  min?: number | string
  max?: number | string
  step?: number | string
  disabled?: boolean
  required?: boolean
}

export function Input({
  label,
  value,
  onChange,
  error,
  placeholder,
  prefix,
  suffix,
  min = '0',
  max,
  step,
  disabled,
  required,
}: InputProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={inputId}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="input-affix">
        {prefix && <b>{prefix}</b>}
        <input
          id={inputId}
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onWheel={(e) => (e.target as HTMLElement).blur()}
          placeholder={placeholder}
          disabled={disabled}
          aria-required={required}
          aria-invalid={!!error}
          aria-describedby={error ? errorId : undefined}
        />
        {suffix && <b>{suffix}</b>}
      </div>
      {error && (
        <small id={errorId} role="alert">
          {error}
        </small>
      )}
    </div>
  )
}
