import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { BUTTON_VARIANTS } from './Button';

interface LinkButtonProps {
  to: string;
  children: ReactNode;
  variant?: keyof typeof BUTTON_VARIANTS;
  className?: string;
  state?: unknown;
}

/**
 * Navigation is a link, not a button, so middle-click and copy-link keep working. The visual
 * treatment is shared with Button so the two never drift apart.
 */
export function LinkButton({ to, children, variant = 'primary', className = '', state }: LinkButtonProps) {
  return (
    <Link
      to={to}
      state={state}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 text-sm font-semibold transition-colors ${BUTTON_VARIANTS[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}
