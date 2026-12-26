import { Check, ExternalLink, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { IncidentStatusBadge } from '@/components/status/MonitorBadges';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { getUserFriendlyErrorMessage } from '@/lib/api/errors';
import {
  getIncidentCode,
  getIncidentCount,
  getIncidentId,
  getIncidentLastSeenAt,
  getIncidentPath,
} from '@/lib/api/normalize';
import { formatDateTime } from '@/lib/format';
import {
  useAcknowledgeIncidentMutation,
  useMonitorIncidentsQuery,
} from '../queries';

export function MonitorIncidentsTab({ monitorId }: { monitorId: string }) {
  const { pushToast } = useToast();
  const {
    data: incidents,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMonitorIncidentsQuery(monitorId);
  const ackMutation = useAcknowledgeIncidentMutation();

  const handleAck = async (incidentId: string) => {
    if (ackMutation.isPending) return;
    try {
      await ackMutation.mutateAsync(incidentId);
      pushToast({
        tone: 'success',
        title: 'Incident acknowledged',
        description: 'Status updated to ACKNOWLEDGED.',
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: 'Could not acknowledge incident',
        description: getUserFriendlyErrorMessage(err),
      });
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <div>
          <CardTitle>Monitor incidents</CardTitle>
          <CardDescription>
            Deduplicated failures scoped to this monitor by contract version, violation code, and normalized path.
          </CardDescription>
        </div>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => void refetch()}
          loading={isFetching && !isLoading}
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </CardHeader>

      {isLoading ? (
        <div className="p-5 space-y-3">
          {[0, 1].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : isError ? (
        <CardContent className="pt-4">
          <EndpointErrorState
            error={error}
            featureName="Monitor incidents"
            endpointHint={`GET /monitors/${monitorId}/incidents`}
            onRetry={() => void refetch()}
          />
        </CardContent>
      ) : !incidents || incidents.length === 0 ? (
        <CardContent className="py-10 text-center space-y-1.5">
          <p className="text-[14.5px] font-medium text-text-primary">
            No incidents for this monitor
          </p>
          <p className="text-[13px] text-text-muted">
            Repeated contract or check failures will appear here automatically.
          </p>
        </CardContent>
      ) : (
        <ul className="divide-y divide-border-subtle">
          {incidents.map((incident, idx) => {
            const id = getIncidentId(incident);
            const code = getIncidentCode(incident);
            const path = getIncidentPath(incident);
            const count = getIncidentCount(incident);
            const lastSeen = getIncidentLastSeenAt(incident);
            const isOpen = incident.status.toUpperCase() === 'OPEN';

            return (
              <li
                key={id || `incident-${idx}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-surface-hover/45 transition-colors"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <IncidentStatusBadge status={incident.status} />
                    <span className="text-[14px] font-medium text-text-primary truncate">
                      {incident.title ?? code ?? 'Contract / Check incident'}
                    </span>
                    {count !== null && count > 1 && (
                      <span className="rounded bg-canvas px-1.5 py-0.5 font-mono text-[11px] text-text-muted border border-border-subtle">
                        {count}×
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-text-faint">
                    {path && <code className="font-mono text-text-muted">{path}</code>}
                    {typeof incident.contractVersion === 'number' && (
                      <span>Contract v{incident.contractVersion}</span>
                    )}
                    {lastSeen && <span>Last seen {formatDateTime(lastSeen)}</span>}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isOpen && id && (
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={ackMutation.isPending && ackMutation.variables === id}
                      onClick={() => void handleAck(id)}
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Acknowledge</span>
                    </Button>
                  )}
                  {id && (
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        to={`/incidents/${encodeURIComponent(id)}`}
                        state={{ incidentSnapshot: incident }}
                      >
                        <span>Details</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
