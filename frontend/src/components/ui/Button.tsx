import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-accent text-[#0E1016] font-medium hover:bg-accent-hover border border-transparent shadow-sm disabled:opacity-50',
  secondary:
    'bg-surface text-text-primary border border-border-subtle hover:bg-surface-hover hover:border-border-strong disabled:opacity-50',
  outline:
    'bg-transparent text-text-primary border border-border-subtle hover:bg-surface hover:border-border-strong disabled:opacity-50',
  ghost:
    'bg-transparent text-text-muted border border-transparent hover:text-text-primary hover:bg-surface/80 disabled:opacity-50',
  danger:
    'bg-critical/15 text-critical border border-critical/35 hover:bg-critical/25 hover:border-critical/50 disabled:opacity-50',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] rounded-md gap-1.5',
  md: 'h-9 px-3.5 text-[13.5px] rounded-md gap-2',
  lg: 'h-10 px-4.5 text-[14px] rounded-md gap-2',
  icon: 'h-8 w-8 rounded-md shrink-0',
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'secondary',
      size = 'md',
      asChild = false,
      loading = false,
      disabled,
      type = 'button',
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        type={asChild ? undefined : type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed select-none focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          className,
        )}
        {...props}
      >
        {loading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
            <span>{children}</span>
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = 'Button';
