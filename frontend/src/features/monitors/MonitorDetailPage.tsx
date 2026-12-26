import * as React from 'react';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Archive,
  ArrowLeft,
  CalendarClock,
  FileCode2,
  Pause,
  Pencil,
  Play,
  RefreshCw,
} from 'lucide-react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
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
import { useToast } from '@/components/ui/Toast';
import { AnalyticsMetricsGrid } from '@/features/analytics/AnalyticsMetricsGrid';
import {
  describeAssertionRule,
  detectExpectedValueType,
  formatExpectedValue,
  operatorRequiresExpected,
  type AssertionOperator,
} from '@/lib/assertions';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import { getCheckId } from '@/lib/api/normalize';
import {
  formatDateTime,
  formatDurationMs,
  formatInterval,
  formatLatencyCompact,
} from '@/lib/format';
import { cn } from '@/lib/cn';
import { ArchiveMonitorDialog } from './ArchiveMonitorDialog';
import {
  useActivateMonitorMutation,
  useMonitorAnalyticsQuery,
  useMonitorDetailQuery,
  usePauseMonitorMutation,
  useResumeMonitorMutation,
  useRunCheckMutation,
} from './queries';
import { ChecksTab } from './tabs/ChecksTab';
import { ContractsTab } from './tabs/ContractsTab';
import { MonitorIncidentsTab } from './tabs/MonitorIncidentsTab';

type DetailTab = 'overview' | 'contracts' | 'checks' | 'incidents';

export function MonitorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const [archiveOpen, setArchiveOpen] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<DetailTab>('overview');
  const [actionError, setActionError] = React.useState<{
    message: string;
    requestId?: string;
  } | null>(null);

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

  const analyticsQuery = useMonitorAnalyticsQuery(id, activeTab === 'overview');
  const activateMutation = useActivateMonitorMutation(id ?? '');
  const pauseMutation = usePauseMonitorMutation(id ?? '');
  const resumeMutation = useResumeMonitorMutation(id ?? '');
  const runCheckMutation = useRunCheckMutation(id ?? '');

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-border-subtle space-y-3">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !monitor) {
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
        <EndpointErrorState
          error={error}
          featureName="Monitor"
          endpointHint={`GET /monitors/${id ?? ':id'}`}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const upperState = monitor.state.toUpperCase();
  const isArchived = upperState === 'ARCHIVED';
  const isDraft = upperState === 'DRAFT';
  const isActive = upperState === 'ACTIVE';
  const isPaused = upperState === 'PAUSED';
  const hasApprovedContract = Boolean(monitor.activeContractId);

  const lifecycleBusy =
    activateMutation.isPending ||
    pauseMutation.isPending ||
    resumeMutation.isPending ||
    runCheckMutation.isPending;

  const runLifecycleAction = async (
    action: () => Promise<unknown>,
    successTitle: string,
    successDesc: string,
  ) => {
    setActionError(null);
    try {
      await action();
      pushToast({ tone: 'success', title: successTitle, description: successDesc });
    } catch (err) {
      setActionError({
        message: getUserFriendlyErrorMessage(err),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  const handleRunCheck = async () => {
    if (!hasApprovedContract || lifecycleBusy) return;
    setActionError(null);
    try {
      const result = await runCheckMutation.mutateAsync();
      const checkId = getCheckId(result);
      pushToast({
        tone: result.outcome === 'PASS' ? 'success' : 'error',
        title: `Check completed: ${result.outcome}`,
        description:
          result.httpStatus === 200 && result.contractPassed === false
            ? 'HTTP 200 succeeded, but contract validation failed.'
            : `Latency: ${formatLatencyCompact(result.latencyMs)}`,
      });
      if (checkId) {
        navigate(`/checks/${encodeURIComponent(checkId)}`, {
          state: { checkSnapshot: result },
        });
      } else {
        setActiveTab('checks');
      }
    } catch (err) {
      setActionError({
        message: getUserFriendlyErrorMessage(err, 'Could not run manual check.'),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  const policyItems = [
    {
      label: 'Check interval',
      value: formatInterval(monitor.config.intervalSeconds),
      hint: 'Scheduled polling cadence',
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

  const tabs: Array<{ id: DetailTab; label: string }> = [
    { id: 'overview', label: 'Overview & policy' },
    { id: 'contracts', label: 'Contracts' },
    { id: 'checks', label: 'Checks' },
    { id: 'incidents', label: 'Incidents' },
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
              <>
                <Button asChild variant="secondary" size="sm">
                  <Link to={`/monitors/${encodeURIComponent(monitor._id)}/edit`}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>
                </Button>

                {isActive && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={pauseMutation.isPending}
                    disabled={lifecycleBusy}
                    onClick={() =>
                      void runLifecycleAction(
                        () => pauseMutation.mutateAsync(),
                        'Monitor paused',
                        'Scheduling leases have been cleared.',
                      )
                    }
                  >
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pause</span>
                  </Button>
                )}

                {isPaused && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={resumeMutation.isPending}
                    disabled={lifecycleBusy || !hasApprovedContract}
                    title={
                      !hasApprovedContract
                        ? 'Approve a contract baseline before resuming.'
                        : 'Resume scheduled monitoring'
                    }
                    onClick={() =>
                      void runLifecycleAction(
                        () => resumeMutation.mutateAsync(),
                        'Monitor resumed',
                        'State updated to ACTIVE.',
                      )
                    }
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </Button>
                )}

                {isDraft && (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={activateMutation.isPending}
                    disabled={lifecycleBusy || !hasApprovedContract}
                    title={
                      !hasApprovedContract
                        ? 'Approve a contract baseline in the Contracts tab first.'
                        : 'Activate scheduled monitoring'
                    }
                    onClick={() =>
                      void runLifecycleAction(
                        () => activateMutation.mutateAsync(),
                        'Monitor activated',
                        'State updated to ACTIVE.',
                      )
                    }
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Activate</span>
                  </Button>
                )}

                <Button
                  variant="primary"
                  size="sm"
                  loading={runCheckMutation.isPending}
                  disabled={lifecycleBusy || !hasApprovedContract}
                  title={
                    !hasApprovedContract
                      ? 'Approve a contract baseline before running checks.'
                      : 'Run a synchronous manual check'
                  }
                  onClick={() => void handleRunCheck()}
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{runCheckMutation.isPending ? 'Checking…' : 'Run check'}</span>
                </Button>

                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setArchiveOpen(true)}
                  disabled={lifecycleBusy}
                >
                  <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Archive</span>
                </Button>
              </>
            )}
          </>
        }
      />

      {actionError && (
        <Alert tone="critical" requestId={actionError.requestId}>
          {actionError.message}
        </Alert>
      )}

      {justCreated && isDraft && (
        <Alert
          tone="success"
          title="Saved as DRAFT configuration"
          actions={
            <Button variant="secondary" size="sm" onClick={() => setActiveTab('contracts')}>
              Capture contract
            </Button>
          }
        >
          This monitor is saved with lifecycle{' '}
          <strong className="font-mono text-[12px] text-text-primary">DRAFT</strong> and health{' '}
          <strong className="font-mono text-[12px] text-text-primary">UNKNOWN</strong>. Next, capture and approve a contract baseline to activate checks.
        </Alert>
      )}

      {isArchived && (
        <Alert tone="warning" title="Archived monitor">
          This monitor is soft-deleted and excluded from the main monitors list. You are viewing it through its direct URL.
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

      {/* Tabs */}
      <Tabs.Root
        value={activeTab}
        onValueChange={(value) => setActiveTab(value as DetailTab)}
        className="space-y-5"
      >
        <Tabs.List
          aria-label="Monitor detail sections"
          className="flex flex-wrap items-center gap-1 border-b border-border-subtle"
        >
          {tabs.map((tab) => (
            <Tabs.Trigger
              key={tab.id}
              value={tab.id}
              className={cn(
                'px-4 py-2.5 text-[13.5px] font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap',
                activeTab === tab.id
                  ? 'border-accent text-text-primary'
                  : 'border-transparent text-text-muted hover:text-text-primary',
              )}
            >
              {tab.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="overview" className="space-y-6 outline-none">
          {/* Monitor Analytics */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-semibold text-text-primary">
                Monitor analytics
              </h2>
              <span className="font-mono text-[11.5px] text-text-faint">
                GET /monitors/:id/analytics
              </span>
            </div>
            <AnalyticsMetricsGrid
              data={analyticsQuery.data}
              isLoading={analyticsQuery.isLoading}
              isError={analyticsQuery.isError}
              error={analyticsQuery.error}
              endpointHint={`GET /monitors/${monitor._id}/analytics`}
              onRetry={() => void analyticsQuery.refetch()}
            />
          </section>

          {/* Monitoring Policy Grid */}
          <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-3">
              <div>
                <CardTitle>Monitoring policy</CardTitle>
                <CardDescription>
                  Request thresholds and state transition rules.
                </CardDescription>
              </div>
              {!isArchived && (
                <Button asChild variant="ghost" size="sm">
                  <Link to={`/monitors/${encodeURIComponent(monitor._id)}/edit`}>
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Link>
                </Button>
              )}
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
            <CardHeader>
              <CardTitle>Stored assertions</CardTitle>
              <CardDescription>
                {monitor.assertions.length === 0
                  ? 'No response assertion rules were configured for this monitor.'
                  : `${monitor.assertions.length} JSON Pointer ${monitor.assertions.length === 1 ? 'rule' : 'rules'} checked on each monitor execution.`}
              </CardDescription>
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

          {/* Contract & Timestamps */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
                    <CardTitle>Active contract</CardTitle>
                  </div>
                  <CardDescription>
                    Approved baseline schema linked to this monitor.
                  </CardDescription>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab('contracts')}>
                  Manage
                </Button>
              </CardHeader>
              <CardContent>
                {monitor.activeContractId ? (
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-[13px] text-text-primary break-all">
                      {monitor.activeContractId}
                    </code>
                    <CopyButton
                      value={monitor.activeContractId}
                      label="Copy"
                      size="sm"
                      className="h-6 px-2 text-[11.5px]"
                    />
                  </div>
                ) : (
                  <div className="rounded-md border border-dashed border-border-subtle bg-canvas/50 px-4 py-3.5 text-[13px] text-text-muted">
                    <p className="font-medium text-text-primary">No active contract yet</p>
                    <p className="mt-1 text-[12.5px] text-text-faint leading-relaxed">
                      Open the Contracts tab to capture a draft schema and approve it to activate monitoring.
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
                      {monitor.lastCheckedAt
                        ? formatDateTime(monitor.lastCheckedAt)
                        : 'Not checked yet'}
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
                      <CopyButton
                        value={monitor._id}
                        label="Copy"
                        size="sm"
                        className="h-6 px-2 text-[11.5px]"
                      />
                    </dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </Tabs.Content>

        <Tabs.Content value="contracts" className="outline-none">
          <ContractsTab monitor={monitor} />
        </Tabs.Content>

        <Tabs.Content value="checks" className="outline-none">
          <ChecksTab monitor={monitor} />
        </Tabs.Content>

        <Tabs.Content value="incidents" className="outline-none">
          <MonitorIncidentsTab monitorId={monitor._id} />
        </Tabs.Content>
      </Tabs.Root>

      <ArchiveMonitorDialog
        open={archiveOpen}
        onOpenChange={setArchiveOpen}
        monitor={monitor}
      />
    </div>
  );
}
