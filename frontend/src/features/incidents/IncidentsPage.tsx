import * as React from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { IncidentStatusBadge } from '@/components/status/MonitorBadges';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  useAcknowledgeIncidentMutation,
  useIncidentsQuery,
} from '@/features/monitors/queries';
import { getUserFriendlyErrorMessage } from '@/lib/api/errors';
import {
  getIncidentCode,
  getIncidentCount,
  getIncidentId,
  getIncidentLastSeenAt,
  getIncidentPath,
} from '@/lib/api/normalize';
import { formatDateTime } from '@/lib/format';

export function IncidentsPage() {
  const { pushToast } = useToast();
  const [search, setSearch] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');

  const {
    data: incidents,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useIncidentsQuery();
  const ackMutation = useAcknowledgeIncidentMutation();

  const filtered = React.useMemo(() => {
    const raw = incidents ?? [];
    const q = search.trim().toLowerCase();
    return raw.filter((item) => {
      if (statusFilter !== 'ALL' && item.status.toUpperCase() !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.monitorName,
          getIncidentCode(item),
          getIncidentPath(item),
          item.summary,
          item.message,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [incidents, search, statusFilter]);

  const openCount = (incidents ?? []).filter(
    (i) => i.status.toUpperCase() === 'OPEN',
  ).length;
  const ackCount = (incidents ?? []).filter(
    (i) => i.status.toUpperCase() === 'ACKNOWLEDGED',
  ).length;
  const resolvedCount = (incidents ?? []).filter(
    (i) => i.status.toUpperCase() === 'RESOLVED',
  ).length;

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
    <div className="space-y-6">
      <PageHeader
        title="Incidents"
        description="Deduplicated failure tracking across your monitors by contract version, violation code, and normalized path."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            loading={isFetching && !isLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        }
      />

      {!isLoading && !isError && (
        <section aria-label="Incident counts" className="grid gap-4 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-[12.5px] text-text-muted">Open</p>
            <p className="mt-1.5 text-[24px] font-semibold text-critical tabular-nums">
              {openCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[12.5px] text-text-muted">Acknowledged</p>
            <p className="mt-1.5 text-[24px] font-semibold text-warning tabular-nums">
              {ackCount}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-[12.5px] text-text-muted">Resolved</p>
            <p className="mt-1.5 text-[24px] font-semibold text-success tabular-nums">
              {resolvedCount}
            </p>
          </Card>
        </section>
      )}

      {!isError && (
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 min-w-0">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-faint"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by code, path, or monitor…"
              aria-label="Filter incidents"
              className="pl-9 pr-8"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-faint hover:text-text-primary cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="sm:w-44">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger aria-label="Filter by incident status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="OPEN">Open</SelectItem>
                <SelectItem value="ACKNOWLEDGED">Acknowledged</SelectItem>
                <SelectItem value="RESOLVED">Resolved</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      )}

      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-5">
            <EndpointErrorState
              error={error}
              featureName="Incidents"
              endpointHint="GET /incidents"
              onRetry={() => void refetch()}
            />
          </div>
        ) : (incidents?.length ?? 0) === 0 ? (
          <div className="px-6 py-14 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-success">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <p className="text-[15px] font-medium text-text-primary">
                No incidents recorded
              </p>
              <p className="text-[13px] text-text-muted leading-relaxed">
                Contract violations and repeated check failures will be grouped and tracked here.
              </p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2.5">
            <p className="text-[14px] font-medium text-text-primary">
              No incidents match your filters
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setSearch('');
                setStatusFilter('ALL');
              }}
            >
              Reset filters
            </Button>
          </div>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {filtered.map((incident, idx) => {
              const id = getIncidentId(incident);
              const code = getIncidentCode(incident);
              const path = getIncidentPath(incident);
              const count = getIncidentCount(incident);
              const lastSeen = getIncidentLastSeenAt(incident);
              const isOpen = incident.status.toUpperCase() === 'OPEN';

              return (
                <li
                  key={id || `inc-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-surface-hover/50 transition-colors"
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
                      {incident.monitorName && (
                        <span className="text-text-muted">{incident.monitorName}</span>
                      )}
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
    </div>
  );
}
