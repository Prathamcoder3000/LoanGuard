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
}: InputProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`

  return (
    <div className={`field ${error ? 'has-error' : ''}`}>
      <label htmlFor={inputId}>{label}</label>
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
          placeholder={placeholder}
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
