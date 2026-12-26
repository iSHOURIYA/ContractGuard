import {
  Activity,
  AlertTriangle,
  Archive,
  CheckCircle2,
  FileEdit,
  HelpCircle,
  PauseCircle,
  XCircle,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type { MonitorHealth, MonitorState } from '@/lib/api/types';

interface StatusPresentation {
  label: string;
  tone: BadgeTone;
  Icon: typeof HelpCircle;
}

const LIFECYCLE_MAP: Record<string, StatusPresentation> = {
  DRAFT: { label: 'Draft', tone: 'warning', Icon: FileEdit },
  ACTIVE: { label: 'Active', tone: 'success', Icon: Activity },
  PAUSED: { label: 'Paused', tone: 'neutral', Icon: PauseCircle },
  ARCHIVED: { label: 'Archived', tone: 'neutral', Icon: Archive },
};

const HEALTH_MAP: Record<string, StatusPresentation> = {
  UNKNOWN: { label: 'Unknown (unmeasured)', tone: 'neutral', Icon: HelpCircle },
  HEALTHY: { label: 'Healthy', tone: 'success', Icon: CheckCircle2 },
  DEGRADED: { label: 'Degraded', tone: 'warning', Icon: AlertTriangle },
  FAILING: { label: 'Failing', tone: 'critical', Icon: XCircle },
};

function fallbackLabel(value: string): string {
  if (!value) return 'Unknown';
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function LifecycleBadge({
  state,
  className,
}: {
  state: MonitorState;
  className?: string;
}) {
  const key = typeof state === 'string' ? state.toUpperCase() : '';
  const config = LIFECYCLE_MAP[key] ?? {
    label: fallbackLabel(key),
    tone: 'neutral' as const,
    Icon: HelpCircle,
  };
  const Icon = config.Icon;

  return (
    <Badge
      tone={config.tone}
      className={className}
      title={`Lifecycle state: ${key || 'UNKNOWN'}`}
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}

export function HealthBadge({
  health,
  compact = false,
  className,
}: {
  health: MonitorHealth;
  compact?: boolean;
  className?: string;
}) {
  const key = typeof health === 'string' ? health.toUpperCase() : '';
  const config = HEALTH_MAP[key] ?? {
    label: fallbackLabel(key),
    tone: 'neutral' as const,
    Icon: HelpCircle,
  };
  const Icon = config.Icon;
  const label = compact && key === 'UNKNOWN' ? 'Unknown' : config.label;

  return (
    <Badge
      tone={config.tone}
      className={className}
      title={
        key === 'UNKNOWN'
          ? 'Monitor health is unmeasured. No checks have been recorded yet.'
          : `Health status: ${key || 'UNKNOWN'}`
      }
    >
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </Badge>
  );
}

export function MethodBadge({ method }: { method: string | undefined }) {
  const label = (method || 'GET').toUpperCase();
  return (
    <span className="inline-flex items-center rounded border border-accent/25 bg-accent/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#B4B5FA]">
      {label}
    </span>
  );
}
