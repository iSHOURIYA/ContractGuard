import {
  ArrowRight,
  FileEdit,
  HelpCircle,
  Info,
  Plus,
  Radar,
  RefreshCw,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  HealthBadge,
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
import { useAuth } from '@/features/auth/AuthContext';
import { useMonitorsQuery } from '@/features/monitors/queries';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { formatRelativeTime, getDisplayHost } from '@/lib/format';
import { ServiceHealthPanel } from './ServiceHealthPanel';

export function OverviewPage() {
  const { user } = useAuth();
  const { data: monitors, isLoading, isError, error, refetch, isFetching } = useMonitorsQuery();

  const items = monitors ?? [];
  const totalCount = items.length;
  const draftCount = items.filter((m) => m.state.toUpperCase() === 'DRAFT').length;
  const unknownHealthCount = items.filter((m) => m.health.toUpperCase() === 'UNKNOWN').length;
  const activeCount = items.filter((m) => m.state.toUpperCase() === 'ACTIVE').length;
  const pausedCount = items.filter((m) => m.state.toUpperCase() === 'PAUSED').length;
  const allDrafts = totalCount > 0 && draftCount === totalCount;
  const recentMonitors = items.slice(0, 6);

  const errorRequestId = isApiError(error) ? error.requestId : undefined;
  const errorDetails = isApiError(error) ? formatValidationDetails(error.details) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description={`Signed in as ${user?.name ?? 'your account'}. Review your saved monitor inventory and ContractGuard platform readiness.`}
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
            <p className="text-[13px] text-text-muted">Draft monitors</p>
            <FileEdit className="h-4 w-4 text-warning shrink-0" aria-hidden="true" />
          </div>
          <div className="mt-2.5 flex items-baseline gap-2">
            {isLoading ? (
              <Skeleton className="h-8 w-14" />
            ) : isError ? (
              <span className="text-[28px] font-semibold text-text-faint tabular-nums">—</span>
            ) : (
              <span className="text-[28px] font-semibold tracking-[-0.02em] text-text-primary tabular-nums leading-none">
                {draftCount}
              </span>
            )}
          </div>
          <p className="mt-2 text-[12px] text-text-faint">
            Saved configurations awaiting future activation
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
          Your {totalCount} {totalCount === 1 ? 'monitor is' : 'monitors are'} stored as draft configuration with unknown health. Scheduled execution is not available in the current backend deployment.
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

        {/* Right column: ContractGuard platform health + honest availability note */}
        <div className="space-y-6">
          <ServiceHealthPanel />

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Info className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                <CardTitle>Platform availability</CardTitle>
              </div>
              <CardDescription>
                What is active in the current API deployment.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-[13px]">
              <div className="space-y-1.5">
                <p className="font-medium text-text-primary">Available now</p>
                <ul className="space-y-1 text-text-muted list-disc pl-4">
                  <li>Account registration, sign in, and session checks</li>
                  <li>Create draft GET monitors with policy thresholds</li>
                  <li>Store JSON Pointer assertion rules</li>
                  <li>List, inspect, and archive owned monitors</li>
                  <li>ContractGuard API and database readiness status</li>
                </ul>
              </div>

              <div className="border-t border-border-subtle pt-3.5 space-y-1.5">
                <p className="font-medium text-text-primary">Planned backend roadmap</p>
                <p className="text-text-faint leading-relaxed">
                  Scheduled check execution, contract capture/approval/versioning, violation evidence views, latency history, incidents, monitor edits, and pause/resume controls will appear here once exposed by the backend.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
