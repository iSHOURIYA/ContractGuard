import * as React from 'react';
import {
  Archive,
  ArrowLeft,
  CalendarClock,
  FileCode2,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  HealthBadge,
  LifecycleBadge,
  MethodBadge,
} from '@/components/status/MonitorBadges';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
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
import {
  describeAssertionRule,
  detectExpectedValueType,
  formatExpectedValue,
  operatorRequiresExpected,
  type AssertionOperator,
} from '@/lib/assertions';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import {
  formatDateTime,
  formatDurationMs,
  formatInterval,
} from '@/lib/format';
import { ArchiveMonitorDialog } from './ArchiveMonitorDialog';
import { useMonitorDetailQuery } from './queries';

export function MonitorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [archiveOpen, setArchiveOpen] = React.useState(false);

  const justCreated = Boolean(
    location.state &&
      typeof location.state === 'object' &&
      'createdDraft' in location.state &&
      (location.state as { createdDraft?: boolean }).createdDraft,
  );

  const {
    data: monitor,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMonitorDetailQuery(id);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-border-subtle space-y-3">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !monitor) {
    const requestId = isApiError(error) ? error.requestId : undefined;
    const isNotFound = isApiError(error) && (error.status === 404 || error.status === 400);
    return (
      <div className="space-y-6">
        <PageHeader
          title="Monitor detail"
          actions={
            <Button asChild variant="secondary" size="sm">
              <Link to="/monitors">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to monitors</span>
              </Link>
            </Button>
          }
        />

        <Alert
          tone="critical"
          title={isNotFound ? 'Monitor unavailable' : 'Could not load monitor'}
          requestId={requestId}
          actions={
            !isNotFound ? (
              <Button variant="secondary" size="sm" onClick={() => void refetch()}>
                Retry
              </Button>
            ) : undefined
          }
        >
          {getUserFriendlyErrorMessage(error, 'Monitor could not be retrieved.')}
        </Alert>
      </div>
    );
  }

  const isArchived = monitor.state.toUpperCase() === 'ARCHIVED';
  const isDraft = monitor.state.toUpperCase() === 'DRAFT';

  const policyItems = [
    {
      label: 'Check interval',
      value: formatInterval(monitor.config.intervalSeconds),
      hint: 'Future polling cadence',
    },
    {
      label: 'Request timeout',
      value: formatDurationMs(monitor.config.timeoutMs),
      hint: 'Max wait per HTTP check',
    },
    {
      label: 'Latency threshold',
      value: formatDurationMs(monitor.config.latencyThresholdMs),
      hint: 'Target response budget',
    },
    {
      label: 'Expected status code',
      value: `HTTP ${monitor.config.expectedStatusCode}`,
      hint: 'Required response status',
    },
    {
      label: 'Failure threshold',
      value: `${monitor.config.failureThreshold} ${monitor.config.failureThreshold === 1 ? 'check' : 'checks'}`,
      hint: 'Consecutive failures before alert',
    },
    {
      label: 'Recovery threshold',
      value: `${monitor.config.recoveryThreshold} ${monitor.config.recoveryThreshold === 1 ? 'check' : 'checks'}`,
      hint: 'Consecutive successes to recover',
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={monitor.name}
        badges={
          <>
            <LifecycleBadge state={monitor.state} />
            <HealthBadge health={monitor.health} />
          </>
        }
        description={
          monitor.description ? (
            monitor.description
          ) : (
            <span className="text-text-faint">No description provided.</span>
          )
        }
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <Link to="/monitors">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Monitors</span>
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
            {!isArchived && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setArchiveOpen(true)}
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Archive</span>
              </Button>
            )}
          </>
        }
      />

      {justCreated && isDraft && (
        <Alert tone="success" title="Saved as DRAFT configuration">
          This monitor is stored in the backend with lifecycle{' '}
          <strong className="font-mono text-[12px] text-text-primary">DRAFT</strong> and health{' '}
          <strong className="font-mono text-[12px] text-text-primary">UNKNOWN</strong>. Monitoring checks are not running yet.
        </Alert>
      )}

      {isArchived && (
        <Alert tone="warning" title="Archived monitor">
          This monitor is soft-deleted and excluded from the main monitors list. You are viewing it through its direct URL.
        </Alert>
      )}

      {!isArchived && isDraft && !justCreated && (
        <Alert tone="info" title="Draft configuration — not scheduled">
          This monitor has not entered scheduled monitoring. Its health is unmeasured (UNKNOWN), and configuration updates (PATCH) are not yet available.
        </Alert>
      )}

      {/* Endpoint bar */}
      <Card>
        <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <MethodBadge method={monitor.request.method} />
            <code className="font-mono text-[13px] text-text-primary break-all">
              {monitor.request.url}
            </code>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <CopyButton value={monitor.request.url} label="Copy URL" variant="secondary" />
          </div>
        </CardContent>
      </Card>

      {/* Monitoring Policy Grid */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Monitoring policy</CardTitle>
            <CardDescription>
              Saved request thresholds and state transition rules.
            </CardDescription>
          </div>
          <Badge tone="neutral">
            <Lock className="h-3 w-3" aria-hidden="true" />
            <span>Read-only</span>
          </Badge>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {policyItems.map((item) => (
              <div
                key={item.label}
                className="rounded-md border border-border-subtle bg-canvas/70 px-4 py-3.5 space-y-1"
              >
                <dt className="text-[12px] text-text-faint">{item.label}</dt>
                <dd className="font-mono text-[14.5px] font-medium text-text-primary tabular-nums">
                  {item.value}
                </dd>
                <p className="text-[11.5px] text-text-faint">{item.hint}</p>
              </div>
            ))}
          </dl>
        </CardContent>
      </Card>

      {/* Stored Assertions Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Stored assertions</CardTitle>
            <CardDescription>
              {monitor.assertions.length === 0
                ? 'No response assertion rules were configured for this monitor.'
                : `${monitor.assertions.length} JSON Pointer ${monitor.assertions.length === 1 ? 'rule' : 'rules'} saved as configuration. Evaluation is not active yet.`}
            </CardDescription>
          </div>
        </CardHeader>

        {monitor.assertions.length === 0 ? (
          <CardContent className="py-8 text-center">
            <p className="text-[13.5px] text-text-muted">
              No assertion rules stored on this monitor.
            </p>
          </CardContent>
        ) : (
          <>
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-sidebar/70 text-[12px] font-medium text-text-muted">
                    <th scope="col" className="py-2.5 pl-5 pr-4">Rule ID</th>
                    <th scope="col" className="py-2.5 px-4">JSON Pointer</th>
                    <th scope="col" className="py-2.5 px-4">Operator</th>
                    <th scope="col" className="py-2.5 px-4">Expected value</th>
                    <th scope="col" className="py-2.5 pl-4 pr-5">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-[13px]">
                  {monitor.assertions.map((rule) => {
                    const needsExpected = operatorRequiresExpected(
                      rule.operator as AssertionOperator,
                    );
                    return (
                      <tr key={rule.id} className="align-top">
                        <td className="py-3 pl-5 pr-4 font-mono text-[12px] text-text-muted whitespace-nowrap">
                          {rule.id}
                        </td>
                        <td className="py-3 px-4 font-mono text-[12.5px] text-text-primary whitespace-nowrap">
                          {rule.path}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <Badge tone="accent" className="font-mono text-[11px]">
                            {rule.operator}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-mono text-[12.5px] text-text-primary">
                          {needsExpected ? (
                            <span className="inline-flex items-center gap-2">
                              <span>{formatExpectedValue(rule.expected)}</span>
                              <span className="text-[11px] text-text-faint">
                                ({detectExpectedValueType(rule.expected)})
                              </span>
                            </span>
                          ) : (
                            <span className="text-text-faint font-sans text-[12px]">
                              Not applicable
                            </span>
                          )}
                        </td>
                        <td className="py-3 pl-4 pr-5 text-[12.5px] text-text-muted">
                          {describeAssertionRule(rule.path, rule.operator, rule.expected)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile assertion cards */}
            <ul className="md:hidden divide-y divide-border-subtle">
              {monitor.assertions.map((rule) => {
                const needsExpected = operatorRequiresExpected(
                  rule.operator as AssertionOperator,
                );
                return (
                  <li key={rule.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[12px] text-text-muted">
                        {rule.id}
                      </span>
                      <Badge tone="accent" className="font-mono text-[11px]">
                        {rule.operator}
                      </Badge>
                    </div>
                    <p className="font-mono text-[13px] text-text-primary break-all">
                      {rule.path}
                      {needsExpected && (
                        <>
                          {' '}
                          <span className="text-text-faint">→</span>{' '}
                          <span>{formatExpectedValue(rule.expected)}</span>
                          <span className="ml-1.5 text-[11px] text-text-faint">
                            ({detectExpectedValueType(rule.expected)})
                          </span>
                        </>
                      )}
                    </p>
                    <p className="text-[12px] text-text-muted">
                      {describeAssertionRule(rule.path, rule.operator, rule.expected)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Card>

      {/* Lifecycle, Contract & Schedule Metadata */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <FileCode2 className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <CardTitle>Active contract</CardTitle>
            </div>
            <CardDescription>
              Baseline response contract associated with this monitor.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {monitor.activeContractId ? (
              <p className="font-mono text-[13px] text-text-primary break-all">
                {monitor.activeContractId}
              </p>
            ) : (
              <div className="rounded-md border border-dashed border-border-subtle bg-canvas/50 px-4 py-3.5 text-[13px] text-text-muted">
                <p className="font-medium text-text-primary">No active contract yet</p>
                <p className="mt-1 text-[12.5px] text-text-faint leading-relaxed">
                  Having no contract ID does not indicate a failure. Contract capture and approval APIs are not available in the current backend deployment.
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
              <CardTitle>Timestamps &amp; scheduling</CardTitle>
            </div>
            <CardDescription>
              Audit timestamps and execution schedule reported by the API.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3.5 sm:grid-cols-2 text-[13px]">
              <div className="space-y-0.5">
                <dt className="text-[12px] text-text-faint">Last checked</dt>
                <dd className="text-text-primary">
                  {monitor.lastCheckedAt ? formatDateTime(monitor.lastCheckedAt) : 'Not checked yet'}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[12px] text-text-faint">Next run</dt>
                <dd className="text-text-primary">
                  {monitor.nextRunAt ? formatDateTime(monitor.nextRunAt) : 'Not scheduled'}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[12px] text-text-faint">Created</dt>
                <dd className="text-text-muted tabular-nums">
                  {formatDateTime(monitor.createdAt)}
                </dd>
              </div>
              <div className="space-y-0.5">
                <dt className="text-[12px] text-text-faint">Updated</dt>
                <dd className="text-text-muted tabular-nums">
                  {formatDateTime(monitor.updatedAt)}
                </dd>
              </div>
              <div className="space-y-0.5 sm:col-span-2 pt-1 border-t border-border-subtle">
                <dt className="text-[12px] text-text-faint">Monitor ID</dt>
                <dd className="flex items-center gap-2">
                  <code className="font-mono text-[12px] text-text-muted break-all">
                    {monitor._id}
                  </code>
                  <CopyButton value={monitor._id} label="Copy" size="sm" className="h-6 px-2 text-[11.5px]" />
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </div>

      <ArchiveMonitorDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        monitor={monitor}
      />
    </div>
  );
}
