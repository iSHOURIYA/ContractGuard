import * as React from 'react';
import { ArrowLeft, Check, RefreshCw } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { IncidentStatusBadge } from '@/components/status/MonitorBadges';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  useAcknowledgeIncidentMutation,
  useIncidentDetailQuery,
} from '@/features/monitors/queries';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import {
  getIncidentCode,
  getIncidentCount,
  getIncidentId,
  getIncidentLastSeenAt,
  getIncidentOpenedAt,
  getIncidentPath,
} from '@/lib/api/normalize';
import type { IncidentRecord } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';

export function IncidentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { pushToast } = useToast();
  const [showRaw, setShowRaw] = React.useState(false);
  const [actionError, setActionError] = React.useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const snapshot =
    location.state &&
    typeof location.state === 'object' &&
    'incidentSnapshot' in location.state
      ? ((location.state as { incidentSnapshot?: IncidentRecord }).incidentSnapshot ?? null)
      : null;

  const {
    data: fetched,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useIncidentDetailQuery(id);

  const ackMutation = useAcknowledgeIncidentMutation();
  const incident = fetched ?? snapshot;

  if (isLoading && !snapshot) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if ((isError && !snapshot) || !incident) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Incident detail"
          actions={
            <Button asChild variant="secondary" size="sm">
              <Link to="/incidents">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to incidents</span>
              </Link>
            </Button>
          }
        />
        <EndpointErrorState
          error={error}
          featureName="Incident"
          endpointHint={`GET /incidents/${id ?? ':id'}`}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const incidentId = getIncidentId(incident) || id || '';
  const code = getIncidentCode(incident);
  const path = getIncidentPath(incident);
  const count = getIncidentCount(incident);
  const openedAt = getIncidentOpenedAt(incident);
  const lastSeenAt = getIncidentLastSeenAt(incident);
  const isOpen = incident.status.toUpperCase() === 'OPEN';

  const handleAck = async () => {
    if (!incidentId || ackMutation.isPending) return;
    setActionError(null);
    try {
      await ackMutation.mutateAsync(incidentId);
      pushToast({
        tone: 'success',
        title: 'Incident acknowledged',
        description: 'Status updated to ACKNOWLEDGED.',
      });
    } catch (err) {
      setActionError({
        message: getUserFriendlyErrorMessage(err),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={incident.title ?? code ?? 'Incident detail'}
        badges={<IncidentStatusBadge status={incident.status} />}
        description={incident.summary ?? incident.message}
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link to="/incidents">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Incidents</span>
              </Link>
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              loading={isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            {isOpen && incidentId && (
              <Button
                variant="primary"
                size="sm"
                loading={ackMutation.isPending}
                onClick={() => void handleAck()}
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Acknowledge</span>
              </Button>
            )}
          </>
        }
      />

      {actionError && (
        <Alert tone="critical" requestId={actionError.requestId}>
          {actionError.message}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Deduplication fingerprint &amp; timeline</CardTitle>
          <CardDescription>
            Repeated failures sharing the same monitor, contract version, violation code, and normalized path are grouped into one incident.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 text-[13px]">
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Violation code</dt>
              <dd className="font-mono text-text-primary">{code ?? '—'}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Normalized path</dt>
              <dd className="font-mono text-text-primary break-all">{path ?? '—'}</dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Contract version</dt>
              <dd className="font-mono text-text-primary">
                {typeof incident.contractVersion === 'number'
                  ? `v${incident.contractVersion}`
                  : '—'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Occurrences</dt>
              <dd className="font-mono text-text-primary tabular-nums">
                {count !== null ? count.toLocaleString() : '—'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Opened</dt>
              <dd className="text-text-muted tabular-nums">
                {openedAt ? formatDateTime(openedAt) : '—'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Last seen</dt>
              <dd className="text-text-muted tabular-nums">
                {lastSeenAt ? formatDateTime(lastSeenAt) : '—'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Acknowledged</dt>
              <dd className="text-text-muted tabular-nums">
                {incident.acknowledgedAt
                  ? formatDateTime(incident.acknowledgedAt)
                  : 'Not acknowledged'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Resolved</dt>
              <dd className="text-text-muted tabular-nums">
                {incident.resolvedAt ? formatDateTime(incident.resolvedAt) : 'Not resolved'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Monitor</dt>
              <dd>
                {incident.monitorId ? (
                  <Link
                    to={`/monitors/${encodeURIComponent(incident.monitorId)}`}
                    className="text-accent hover:text-accent-hover underline underline-offset-4"
                  >
                    {incident.monitorName ?? incident.monitorId}
                  </Link>
                ) : (
                  '—'
                )}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      <div className="space-y-2">
        <Button variant="ghost" size="sm" onClick={() => setShowRaw((prev) => !prev)}>
          {showRaw ? 'Hide raw incident payload' : 'Inspect raw incident payload'}
        </Button>
        {showRaw && (
          <div className="rounded-lg border border-border-subtle bg-canvas overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-border-subtle bg-sidebar/50">
              <span className="font-mono text-[11.5px] text-text-muted">
                GET /incidents/{incidentId}
              </span>
              <CopyButton value={JSON.stringify(incident, null, 2)} label="Copy JSON" size="sm" />
            </div>
            <pre className="p-4 overflow-x-auto max-h-96 font-mono text-[12px] leading-relaxed text-[#D8E0EF]">
              <code>{JSON.stringify(incident, null, 2)}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
