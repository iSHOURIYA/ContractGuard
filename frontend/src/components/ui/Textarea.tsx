import * as React from 'react';
import { cn } from '@/lib/cn';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
  monospace?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError = false, monospace = false, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={hasError || undefined}
      className={cn(
        'flex min-h-[84px] w-full rounded-md border bg-input px-3 py-2 text-[13.5px] text-text-primary placeholder:text-text-faint transition-colors duration-150 resize-y',
        'border-border-subtle hover:border-border-strong focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25',
        'disabled:cursor-not-allowed disabled:opacity-60',
        hasError && 'border-critical/70 focus:border-critical focus:ring-critical/20',
        monospace && 'font-mono text-[12.5px]',
        className,
      )}
      {...props}
    />
  ),
);
Textarea.displayName = 'Textarea';
