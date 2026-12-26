import * as React from 'react';
import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
  monospace?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', hasError = false, monospace = false, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      aria-invalid={hasError || undefined}
      className={cn(
        'flex h-9 w-full rounded-md border bg-input px-3 py-1.5 text-[13.5px] text-text-primary placeholder:text-text-faint transition-colors duration-150',
        'border-border-subtle hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
        'disabled:cursor-not-allowed disabled:opacity-60 disabled:bg-surface/40',
        hasError && 'border-critical/70 focus:border-critical focus:ring-critical/20',
        monospace && 'font-mono text-[12.5px]',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
