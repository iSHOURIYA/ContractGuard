import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/cn';

export type AlertTone = 'info' | 'success' | 'warning' | 'critical';

const TONE_MAP: Record<
  AlertTone,
  { container: string; icon: React.ComponentType<{ className?: string }>; iconColor: string }
> = {
  info: {
    container: 'border-accent/30 bg-accent/10 text-text-primary',
    icon: Info,
    iconColor: 'text-accent',
  },
  success: {
    container: 'border-success/30 bg-success/10 text-text-primary',
    icon: CheckCircle2,
    iconColor: 'text-success',
  },
  warning: {
    container: 'border-warning/30 bg-warning/10 text-text-primary',
    icon: AlertTriangle,
    iconColor: 'text-warning',
  },
  critical: {
    container: 'border-critical/35 bg-critical/10 text-text-primary',
    icon: AlertCircle,
    iconColor: 'text-critical',
  },
};

export interface AlertProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: AlertTone;
  title?: string;
  requestId?: string;
  actions?: React.ReactNode;
}

export function Alert({
  tone = 'info',
  title,
  requestId,
  actions,
  className,
  children,
  ...props
}: AlertProps) {
  const config = TONE_MAP[tone];
  const Icon = config.icon;
  return (
    <div
      role={tone === 'critical' ? 'alert' : 'status'}
      className={cn(
        'flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-lg border px-4 py-3 text-[13px] leading-relaxed',
        config.container,
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className={cn('h-4 w-4 shrink-0 mt-0.5', config.iconColor)} aria-hidden="true" />
        <div className="min-w-0 space-y-1">
          {title && <p className="font-medium text-text-primary">{title}</p>}
          {children && <div className="text-text-muted">{children}</div>}
          {requestId && (
            <p className="text-[12px] text-text-faint font-mono break-all">
              Request ID: {requestId}
            </p>
          )}
        </div>
      </div>
      {actions && <div className="shrink-0 sm:ml-4 flex items-center gap-2">{actions}</div>}
    </div>
  );
}
