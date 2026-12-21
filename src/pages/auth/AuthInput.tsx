import React, { forwardRef, useId, useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

export interface AuthInputProps {
  label: string;
  type?: 'text' | 'email' | 'password';
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  error?: string;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
}

export const AuthInput = forwardRef<HTMLInputElement, AuthInputProps>(
  (
    {
      label,
      type = 'text',
      value,
      onChange,
      autoComplete,
      inputMode,
      required,
      minLength,
      maxLength,
      error,
      showPasswordLabel = 'Show password',
      hidePasswordLabel = 'Hide password',
    },
    ref
  ) => {
    const id = useId();
    const errorId = `${id}-err`;
    const isPassword = type === 'password';
    const [revealed, setRevealed] = useState(false);

    return (
      <div>
        <div className="jf-auth-field">
          <input
            ref={ref}
            id={id}
            type={isPassword && revealed ? 'text' : type}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder=" "
            autoComplete={autoComplete}
            inputMode={inputMode}
            required={required}
            minLength={minLength}
            maxLength={maxLength}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`jf-auth-input ${isPassword ? 'jf-auth-input-has-btn' : ''}`}
          />
          <label htmlFor={id} className="jf-auth-label">
            {label}
          </label>
          {isPassword && (
            <button
              type="button"
              onClick={() => setRevealed((v) => !v)}
              aria-label={revealed ? hidePasswordLabel : showPasswordLabel}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17BEFF]"
            >
              {revealed ? (
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        {error && (
          <p
            id={errorId}
            className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-[#FF5C7A]"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  }
);

AuthInput.displayName = 'AuthInput';
