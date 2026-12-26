import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Archive,
  CheckCircle2,
  Eye,
  FileEdit,
  HelpCircle,
  History,
  PauseCircle,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import type {
  CheckOutcome,
  ContractStatus,
  IncidentStatus,
  MonitorHealth,
  MonitorState,
} from '@/lib/api/types';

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

const CONTRACT_MAP: Record<string, StatusPresentation> = {
  DRAFT: { label: 'Draft', tone: 'warning', Icon: FileEdit },
  APPROVED: { label: 'Approved', tone: 'success', Icon: ShieldCheck },
  SUPERSEDED: { label: 'Superseded', tone: 'neutral', Icon: History },
};

const CHECK_OUTCOME_MAP: Record<string, StatusPresentation> = {
  PASS: { label: 'Pass', tone: 'success', Icon: CheckCircle2 },
  WARNING: { label: 'Warning', tone: 'warning', Icon: AlertTriangle },
  FAIL: { label: 'Fail', tone: 'critical', Icon: XCircle },
  ERROR: { label: 'Error', tone: 'critical', Icon: AlertCircle },
};

const INCIDENT_STATUS_MAP: Record<string, StatusPresentation> = {
  OPEN: { label: 'Open', tone: 'critical', Icon: AlertCircle },
  ACKNOWLEDGED: { label: 'Acknowledged', tone: 'warning', Icon: Eye },
  RESOLVED: { label: 'Resolved', tone: 'success', Icon: CheckCircle2 },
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

export function ContractStatusBadge({
  status,
  className,
}: {
  status: ContractStatus;
  className?: string;
}) {
  const key = typeof status === 'string' ? status.toUpperCase() : '';
  const config = CONTRACT_MAP[key] ?? {
    label: fallbackLabel(key),
    tone: 'neutral' as const,
    Icon: HelpCircle,
  };
  const Icon = config.Icon;
  return (
    <Badge tone={config.tone} className={className}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}

export function CheckOutcomeBadge({
  outcome,
  className,
}: {
  outcome: CheckOutcome;
  className?: string;
}) {
  const key = typeof outcome === 'string' ? outcome.toUpperCase() : '';
  const config = CHECK_OUTCOME_MAP[key] ?? {
    label: fallbackLabel(key),
    tone: 'neutral' as const,
    Icon: HelpCircle,
  };
  const Icon = config.Icon;
  return (
    <Badge tone={config.tone} className={className}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}

export function IncidentStatusBadge({
  status,
  className,
}: {
  status: IncidentStatus;
  className?: string;
}) {
  const key = typeof status === 'string' ? status.toUpperCase() : '';
  const config = INCIDENT_STATUS_MAP[key] ?? {
    label: fallbackLabel(key),
    tone: 'neutral' as const,
    Icon: HelpCircle,
  };
  const Icon = config.Icon;
  return (
    <Badge tone={config.tone} className={className}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </Badge>
  );
}

export function PassFailPill({
  label,
  passed,
}: {
  label: string;
  passed: boolean | null | undefined;
}) {
  if (passed === true) {
    return (
      <Badge tone="success" className="font-mono text-[11px]">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }
  if (passed === false) {
    return (
      <Badge tone="critical" className="font-mono text-[11px]">
        <XCircle className="h-3 w-3" aria-hidden="true" />
        <span>{label}</span>
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="font-mono text-[11px]">
      <HelpCircle className="h-3 w-3" aria-hidden="true" />
      <span>{label}: —</span>
    </Badge>
  );
}

export function HttpStatusBadge({ status }: { status: number | null | undefined }) {
  if (status === null || status === undefined) {
    return <span className="font-mono text-[12px] text-text-faint">—</span>;
  }
  const tone: BadgeTone =
    status >= 200 && status < 300
      ? 'success'
      : status >= 300 && status < 500
        ? 'warning'
        : 'critical';
  return (
    <Badge tone={tone} className="font-mono text-[11.5px] tabular-nums">
      HTTP {status}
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
