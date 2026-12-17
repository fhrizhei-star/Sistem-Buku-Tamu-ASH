import type { ReactNode } from 'react'

interface FormFieldProps {
  id: string
  label: string
  required?: boolean
  optionalTag?: string
  helperText?: string
  error?: string
  isValid?: boolean
  shakeKey?: number
  className?: string
  children: ReactNode
}

export function FormField({
  id,
  label,
  required = false,
  optionalTag,
  helperText,
  error,
  isValid = false,
  shakeKey = 0,
  className = '',
  children,
}: FormFieldProps) {
  return (
    <div
      key={error ? `${id}-err-${shakeKey}` : id}
      className={`flex flex-col gap-1.5 ${error ? 'anim-shake' : ''} ${className}`}
    >
      <div className="flex min-h-[24px] items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-semibold tracking-wide text-white sm:text-sm"
        >
          {label}
          {required ? (
            <span className="ml-1 text-gold-400" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>

        {optionalTag ? (
          <span className="shrink-0 rounded-md border border-white/30 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-white">
            {optionalTag}
          </span>
        ) : isValid && !error ? (
          <span
            className="anim-pop-check inline-flex shrink-0 items-center gap-1 rounded-md bg-school-100 px-2 py-0.5 text-[11px] font-semibold text-school-800"
            aria-label="Terisi"
          >
            <svg
              className="h-3 w-3"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M3.5 8.5L6.5 11.5L12.5 4.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Terisi
          </span>
        ) : null}
      </div>

      {children}

      {helperText && !error ? (
        <p id={`${id}-hint`} className="text-xs leading-relaxed text-white/80">
          {helperText}
        </p>
      ) : null}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="inline-flex items-start gap-1.5 rounded-lg bg-[#FEF3F2] px-2.5 py-1.5 text-xs font-semibold text-[#B42318]"
        >
          <svg
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="8"
              cy="8"
              r="6.5"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M8 4.75V8.5M8 11.25H8.01"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  )
}
