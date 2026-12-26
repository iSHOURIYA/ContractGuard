import { Activity, AlertCircle, Gauge, ShieldCheck } from 'lucide-react';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { normalizeAnalytics } from '@/lib/api/normalize';
import type { AnalyticsPayload } from '@/lib/api/types';
import { formatLatencyCompact, formatPercent } from '@/lib/format';

interface AnalyticsMetricsGridProps {
  data: AnalyticsPayload | undefined;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  endpointHint: string;
  showOpenIncidents?: boolean;
  onRetry?: () => void;
}

export function AnalyticsMetricsGrid({
  data,
  isLoading,
  isError,
  error,
  endpointHint,
  showOpenIncidents = false,
  onRetry,
}: AnalyticsMetricsGridProps) {
  if (isLoading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="p-4 space-y-2.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-36" />
          </Card>
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EndpointErrorState
        error={error}
        featureName="Analytics"
        endpointHint={endpointHint}
        onRetry={onRetry}
      />
    );
  }

  const metrics = normalizeAnalytics(data);
  const windowNote = metrics.windowLabel ?? 'Sampled checks';

  const items = [
    {
      label: 'Executed checks',
      value: metrics.executedChecks !== null ? metrics.executedChecks.toLocaleString() : '—',
      hint: windowNote,
      icon: Activity,
      tone: 'text-accent',
    },
    {
      label: 'Availability',
      value: formatPercent(metrics.availabilityPct),
      hint: 'Expected HTTP status rate',
      icon: Activity,
      tone: 'text-success',
    },
    {
      label: 'Contract compliance',
      value: formatPercent(metrics.contractCompliancePct),
      hint: 'Responses passing schema contract',
      icon: ShieldCheck,
      tone: 'text-accent',
    },
    {
      label: 'Latency (avg / p95)',
      value:
        metrics.avgLatencyMs !== null || metrics.p95LatencyMs !== null
          ? `${formatLatencyCompact(metrics.avgLatencyMs)} / ${formatLatencyCompact(metrics.p95LatencyMs)}`
          : '—',
      hint: 'Measured response time',
      icon: Gauge,
      tone: 'text-warning',
    },
  ];

  if (showOpenIncidents && metrics.openIncidents !== null) {
    items.push({
      label: 'Open incidents',
      value: metrics.openIncidents.toLocaleString(),
      hint: 'Deduplicated active issues',
      icon: AlertCircle,
      tone: metrics.openIncidents > 0 ? 'text-critical' : 'text-success',
    });
  }

  return (
    <div
      className={
        items.length === 5
          ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-5'
          : 'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'
      }
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12.5px] text-text-muted">{item.label}</p>
              <Icon className={`h-4 w-4 shrink-0 ${item.tone}`} aria-hidden="true" />
            </div>
            <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-text-primary tabular-nums leading-tight">
              {item.value}
            </p>
            <p className="mt-1 text-[11.5px] text-text-faint">{item.hint}</p>
          </Card>
        );
      })}
    </div>
  );
}
