import {
  Activity,
  ArrowRight,
  HelpCircle,
  Info,
  Plus,
  Radar,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import {
  HealthBadge,
  IncidentStatusBadge,
  LifecycleBadge,
  MethodBadge,
} from '@/components/status/MonitorBadges';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { AnalyticsMetricsGrid } from '@/features/analytics/AnalyticsMetricsGrid';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useIncidentsQuery,
  useMonitorsQuery,
  useOverviewAnalyticsQuery,
} from '@/features/monitors/queries';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import {
  getIncidentCode,
  getIncidentId,
  getIncidentLastSeenAt,
  getIncidentPath,
} from '@/lib/api/normalize';
import { formatRelativeTime, getDisplayHost } from '@/lib/format';
import { ServiceHealthPanel } from './ServiceHealthPanel';

export function OverviewPage() {
  const { user } = useAuth();
  const { data: monitors, isLoading, isError, error, refetch, isFetching } = useMonitorsQuery();
  const analyticsQuery = useOverviewAnalyticsQuery();
  const incidentsQuery = useIncidentsQuery();

  const items = monitors ?? [];
  const totalCount = items.length;
  const draftCount = items.filter((m) => m.state.toUpperCase() === 'DRAFT').length;
  const unknownHealthCount = items.filter((m) => m.health.toUpperCase() === 'UNKNOWN').length;
  const activeCount = items.filter((m) => m.state.toUpperCase() === 'ACTIVE').length;
  const pausedCount = items.filter((m) => m.state.toUpperCase() === 'PAUSED').length;
  const allDrafts = totalCount > 0 && draftCount === totalCount;
  const recentMonitors = items.slice(0, 6);
  const recentIncidents = (incidentsQuery.data ?? []).slice(0, 4);

  const errorRequestId = isApiError(error) ? error.requestId : undefined;
  const errorDetails = isApiError(error) ? formatValidationDetails(error.details) : [];

  const handleRefreshAll = () => {
    void refetch();
    void analyticsQuery.refetch();
    void incidentsQuery.refetch();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={`Signed in as ${user?.name ?? 'your account'}. Review monitor inventory, analytics, incidents, and platform readiness.`}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefreshAll}
            loading={(isFetching || analyticsQuery.isFetching) && !isLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        }
      />

      {isError && (
        <Alert
          tone="critical"
          title="Could not load monitors"
          requestId={errorRequestId}
          actions={
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        >
          <p>{getUserFriendlyErrorMessage(error)}</p>
          {errorDetails.length > 0 && (
            <ul className="mt-1 list-disc pl-4 text-[12.5px]">
              {errorDetails.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      {/* Honest KPI Strip derived exclusively from GET /monitors */}
      <section aria-label="Monitor inventory counts" className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-text-muted">Total listed monitors</p>
            <Radar className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            {isLoading ? (
              <Skeleton className="h-8 w-14" />
            ) : isError ? (
              <span className="text-[28px] font-semibold text-text-faint tabular-nums">—</span>
            ) : (
              <span className="text-[28px] font-semibold tracking-[-0.02em] text-text-primary tabular-nums leading-none">
                {totalCount}
              </span>
            )}
          </div>
          <p className="mt-2 text-[12px] text-text-faint">
            Non-archived monitors owned by your account
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-text-muted">Active / Draft</p>
            <Activity className="h-4 w-4 text-success shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : isError ? (
              <span className="text-[28px] font-semibold text-text-faint tabular-nums">—</span>
            ) : (
              <span className="text-[28px] font-semibold tracking-[-0.02em] text-text-primary tabular-nums leading-none">
                {activeCount} <span className="text-[18px] text-text-faint">/</span> {draftCount}
              </span>
            )}
          </div>
          <p className="mt-2 text-[12px] text-text-faint">
            Active monitors vs. draft configurations
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[13px] text-text-muted">Unknown health</p>
            <HelpCircle className="h-4 w-4 text-unknown shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            {isLoading ? (
              <Skeleton className="h-8 w-14" />
            ) : isError ? (
              <span className="text-[28px] font-semibold text-text-faint tabular-nums">—</span>
            ) : (
              <span className="text-[28px] font-semibold tracking-[-0.02em] text-text-primary tabular-nums leading-none">
                {unknownHealthCount}
              </span>
            )}
          </div>
          <p className="mt-2 text-[12px] text-text-faint">
            Unmeasured — unknown does not mean healthy
          </p>
        </Card>
      </section>

      {/* Account analytics from GET /analytics/overview (graceful 404 when undeployed) */}
      <section aria-label="Account analytics" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[14.5px] font-semibold text-text-primary">
            Account analytics
          </h2>
          <span className="font-mono text-[11.5px] text-text-faint">
            GET /analytics/overview
          </span>
        </div>
        <AnalyticsMetricsGrid
          data={analyticsQuery.data}
          isLoading={analyticsQuery.isLoading}
          isError={analyticsQuery.isError}
          error={analyticsQuery.error}
          endpointHint="GET /analytics/overview"
          showOpenIncidents
          onRetry={() => void analyticsQuery.refetch()}
        />
      </section>

      {/* Contextual status callout when inventory is all drafts */}
      {!isLoading && !isError && allDrafts && (
        <Alert
          tone="info"
          title="Draft monitors have not run checks yet"
          actions={
            <div className="flex items-center gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link to="/monitors">View monitors</Link>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link to="/monitors/new">Create monitor</Link>
              </Button>
            </div>
          }
        >
          Your {totalCount} {totalCount === 1 ? 'monitor is' : 'monitors are'} stored as draft configuration with unknown health. Capture and approve a contract baseline on a monitor to activate checks.
        </Alert>
      )}

      {/* Real inventory lifecycle distribution bar (shown only when monitors exist) */}
      {!isLoading && !isError && totalCount > 0 && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-text-primary">
                Lifecycle distribution
              </h2>
              <span className="text-[12px] text-text-faint tabular-nums">
                {totalCount} non-archived {totalCount === 1 ? 'monitor' : 'monitors'}
              </span>
            </div>

            <div
              className="flex h-2 w-full overflow-hidden rounded-full bg-canvas border border-border-subtle"
              role="img"
              aria-label={`Draft: ${draftCount}, Active: ${activeCount}, Paused: ${pausedCount}`}
            >
              {draftCount > 0 && (
                <div
                  className="bg-warning h-full"
                  style={{ width: `${(draftCount / totalCount) * 100}%` }}
                />
              )}
              {activeCount > 0 && (
                <div
                  className="bg-success h-full"
                  style={{ width: `${(activeCount / totalCount) * 100}%` }}
                />
              )}
              {pausedCount > 0 && (
                <div
                  className="bg-unknown h-full"
                  style={{ width: `${(pausedCount / totalCount) * 100}%` }}
                />
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[12.5px] text-text-muted tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-warning" aria-hidden="true" />
                Draft: <strong className="font-medium text-text-primary">{draftCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-success" aria-hidden="true" />
                Active: <strong className="font-medium text-text-primary">{activeCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-unknown" aria-hidden="true" />
                Paused: <strong className="font-medium text-text-primary">{pausedCount}</strong>
              </span>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] items-start">
        {/* Recent monitors list */}
        <Card className="overflow-hidden">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Recent monitors</CardTitle>
              <CardDescription>
                Ordered newest first from the backend inventory.
              </CardDescription>
            </div>
            {totalCount > 0 && (
              <Button asChild variant="ghost" size="sm">
                <Link to="/monitors">
                  <span>View all</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </Button>
            )}
          </CardHeader>

          {isLoading ? (
            <div className="p-5 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-2">
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-64" />
                  </div>
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <CardContent>
              <p className="text-[13.5px] text-text-muted">
                Monitor data is temporarily unavailable. Use Retry above to try again.
              </p>
            </CardContent>
          ) : recentMonitors.length === 0 ? (
            <CardContent className="py-10 text-center space-y-4">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-accent">
                <Radar className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-sm mx-auto">
                <p className="text-[15px] font-medium text-text-primary">
                  No monitors configured yet
                </p>
                <p className="text-[13px] text-text-muted leading-relaxed">
                  Create your first draft monitor with an HTTP GET endpoint, policy thresholds, and optional JSON Pointer assertions.
                </p>
              </div>
              <Button asChild variant="primary">
                <Link to="/monitors/new">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create monitor</span>
                </Link>
              </Button>
            </CardContent>
          ) : (
            <ul className="divide-y divide-border-subtle">
              {recentMonitors.map((monitor) => (
                <li key={monitor._id}>
                  <Link
                    to={`/monitors/${encodeURIComponent(monitor._id)}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-5 py-3.5 hover:bg-surface-hover/65 transition-colors"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-[14px] font-medium text-text-primary truncate">
                        {monitor.name}
                      </p>
                      <div className="flex items-center gap-2 min-w-0">
                        {monitor.request?.method && (
                          <MethodBadge method={monitor.request.method} />
                        )}
                        <span className="font-mono text-[12px] text-text-faint truncate">
                          {monitor.request?.url
                            ? getDisplayHost(monitor.request.url)
                            : 'Open detail to inspect endpoint'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <LifecycleBadge state={monitor.state} />
                      <HealthBadge health={monitor.health} compact />
                      {monitor.createdAt && (
                        <span className="hidden xl:inline text-[12px] text-text-faint ml-1">
                          {formatRelativeTime(monitor.createdAt)}
                        </span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Right column: Recent incidents + ContractGuard platform health + API note */}
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-3">
              <div>
                <CardTitle>Recent incidents</CardTitle>
                <CardDescription>
                  Deduplicated failures from GET /incidents.
                </CardDescription>
              </div>
              {recentIncidents.length > 0 && (
                <Button asChild variant="ghost" size="sm">
                  <Link to="/incidents">View all</Link>
                </Button>
              )}
            </CardHeader>
            {incidentsQuery.isLoading ? (
              <div className="p-5 space-y-2.5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : incidentsQuery.isError ? (
              <CardContent className="pt-4">
                <EndpointErrorState
                  error={incidentsQuery.error}
                  featureName="Incidents"
                  endpointHint="GET /incidents"
                  onRetry={() => void incidentsQuery.refetch()}
                />
              </CardContent>
            ) : recentIncidents.length === 0 ? (
              <CardContent className="py-6 text-[13px] text-text-muted">
                No incidents recorded yet.
              </CardContent>
            ) : (
              <ul className="divide-y divide-border-subtle">
                {recentIncidents.map((inc, idx) => {
                  const incId = getIncidentId(inc);
                  const code = getIncidentCode(inc);
                  const path = getIncidentPath(inc);
                  const lastSeen = getIncidentLastSeenAt(inc);
                  return (
                    <li key={incId || `ov-inc-${idx}`}>
                      <Link
                        to={incId ? `/incidents/${encodeURIComponent(incId)}` : '/incidents'}
                        state={incId ? { incidentSnapshot: inc } : undefined}
                        className="block px-5 py-3 hover:bg-surface-hover/55 transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium text-text-primary truncate">
                            {inc.title ?? code ?? 'Incident'}
                          </span>
                          <IncidentStatusBadge status={inc.status} />
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11.5px] text-text-faint">
                          <span className="font-mono truncate">{path ?? inc.monitorName ?? '—'}</span>
                          {lastSeen && <span className="shrink-0">{formatRelativeTime(lastSeen)}</span>}
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <ServiceHealthPanel />

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                <CardTitle>API scope</CardTitle>
              </div>
              <CardDescription>
                Aligned with the updated API_DOCUMENTATION.md specification.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <p className="text-text-muted leading-relaxed">
                Auth, monitor lifecycle (edit, activate, pause, resume, manual check), contract capture/approval, check history, incidents, and analytics are wired in the frontend.
              </p>
              <p className="text-[12.5px] text-text-faint leading-relaxed">
                If any new panel shows <code className="font-mono text-[11.5px]">404 NOT_FOUND</code>, redeploy the updated backend release to activate it. Deployment simulator, password reset, refresh tokens, and pagination remain out of scope.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
