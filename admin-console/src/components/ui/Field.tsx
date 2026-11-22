import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

const CONTROL =
  'block w-full min-h-11 rounded-control border bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus-visible:outline-3 focus-visible:outline-accent';

interface FieldShellProps {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

export function FieldShell({ id, label, hint, error, children, className = '' }: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1.5 text-xs font-medium text-bad">
          {error}
        </p>
      )}
    </div>
  );
}

interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  prefix?: string;
  suffix?: string;
}

export function TextInput({
  id,
  label,
  hint,
  error,
  prefix,
  suffix,
  className = '',
  ...rest
}: TextInputProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <div
        className={`flex items-stretch overflow-hidden rounded-control border bg-surface focus-within:outline-3 focus-within:outline-accent ${
          error ? 'border-bad' : 'border-line-strong'
        }`}
      >
        {prefix && (
          <span className="flex items-center border-r border-line bg-sunken px-3 text-sm text-ink-soft">
            {prefix}
          </span>
        )}
        <input
          {...rest}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy === '' ? undefined : describedBy}
          className={`min-h-11 w-full border-0 bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted/80 focus:outline-none ${className}`}
        />
        {suffix && (
          <span className="flex items-center border-l border-line bg-sunken px-3 text-sm text-ink-soft">
            {suffix}
          </span>
        )}
      </div>
    </FieldShell>
  );
}

interface SelectInputProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}

export function SelectInput({
  id,
  label,
  hint,
  error,
  children,
  className = '',
  ...rest
}: SelectInputProps) {
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
    .filter(Boolean)
    .join(' ');
  return (
    <FieldShell id={id} label={label} hint={hint} error={error}>
      <select
        {...rest}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy === '' ? undefined : describedBy}
        className={`${CONTROL} ${error ? 'border-bad' : 'border-line-strong'} ${className}`}
      >
        {children}
      </select>
    </FieldShell>
  );
}

interface CheckboxFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'type'> {
  id: string;
  label: string;
  hint?: string;
}

export function CheckboxField({ id, label, hint, className = '', ...rest }: CheckboxFieldProps) {
  return (
    <div className={`flex items-start gap-3 ${className}`}>
      <input
        {...rest}
        id={id}
        type="checkbox"
        className="mt-1 size-5 shrink-0 rounded border-line-strong text-accent accent-accent"
      />
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium text-ink">
          {label}
        </label>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
    </div>
  );
}
