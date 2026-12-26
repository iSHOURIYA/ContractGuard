import * as React from 'react';
import {
  AlertTriangle,
  ExternalLink,
  Play,
  RefreshCw,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import {
  CheckOutcomeBadge,
  HttpStatusBadge,
  PassFailPill,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import { getCheckId, getCheckTimestamp } from '@/lib/api/normalize';
import type { MonitorDetail } from '@/lib/api/types';
import { formatDateTime, formatLatencyCompact } from '@/lib/format';
import { useMonitorChecksQuery, useRunCheckMutation } from '../queries';

export function ChecksTab({ monitor }: { monitor: MonitorDetail }) {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const [limit, setLimit] = React.useState(50);
  const [runError, setRunError] = React.useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const {
    data: checks,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMonitorChecksQuery(monitor._id, limit);

  const runMutation = useRunCheckMutation(monitor._id);
  const canRunCheck =
    Boolean(monitor.activeContractId) && monitor.state.toUpperCase() !== 'ARCHIVED';

  const handleRunCheck = async () => {
    if (!canRunCheck || runMutation.isPending) return;
    setRunError(null);
    try {
      const result = await runMutation.mutateAsync();
      const checkId = getCheckId(result);
      pushToast({
        tone: result.outcome === 'PASS' ? 'success' : 'error',
        title: `Check finished: ${result.outcome}`,
        description:
          result.httpStatus === 200 && result.contractPassed === false
            ? 'HTTP 200 returned, but contract validation failed.'
            : `Completed in ${formatLatencyCompact(result.latencyMs)}.`,
      });
      if (checkId) {
        navigate(`/checks/${encodeURIComponent(checkId)}`, {
          state: { checkSnapshot: result },
        });
      }
    } catch (err) {
      setRunError({
        message: getUserFriendlyErrorMessage(err, 'Could not run manual check.'),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Check history</CardTitle>
            <CardDescription>
              Retained for 30 days (max 100 per query). Click any check to inspect contract compliance and violation evidence.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="w-28">
              <Select value={String(limit)} onValueChange={(v) => setLimit(Number(v))}>
                <SelectTrigger aria-label="Check history limit" className="h-8 text-[12.5px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="25">Last 25</SelectItem>
                  <SelectItem value="50">Last 50</SelectItem>
                  <SelectItem value="100">Last 100</SelectItem>
                </SelectContent>
              </Select>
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
            {monitor.state.toUpperCase() !== 'ARCHIVED' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => void handleRunCheck()}
                loading={runMutation.isPending}
                disabled={!canRunCheck}
                title={
                  !monitor.activeContractId
                    ? 'Approve a contract baseline before running a check.'
                    : 'Run a synchronous manual check now.'
                }
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{runMutation.isPending ? 'Running…' : 'Run check'}</span>
              </Button>
            )}
          </div>
        </CardHeader>

        {!monitor.activeContractId && monitor.state.toUpperCase() !== 'ARCHIVED' && (
          <div className="px-5 pt-4">
            <Alert tone="info" title="Approved contract required">
              Capture and approve a contract in the Contracts tab before running manual or scheduled checks.
            </Alert>
          </div>
        )}

        {runError && (
          <div className="px-5 pt-4">
            <Alert tone="critical" requestId={runError.requestId}>
              {runError.message}
            </Alert>
          </div>
        )}

        {isLoading ? (
          <div className="p-5 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : isError ? (
          <CardContent className="pt-4">
            <EndpointErrorState
              error={error}
              featureName="Check history"
              endpointHint={`GET /monitors/${monitor._id}/checks?limit=${limit}`}
              onRetry={() => void refetch()}
            />
          </CardContent>
        ) : !checks || checks.length === 0 ? (
          <CardContent className="py-10 text-center space-y-2">
            <p className="text-[14.5px] font-medium text-text-primary">
              No checks recorded yet
            </p>
            <p className="text-[13px] text-text-muted">
              {canRunCheck
                ? 'Run a manual check above or wait for the next scheduled execution.'
                : 'Approve a contract baseline first to enable check execution.'}
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-sidebar/70 text-[12px] font-medium text-text-muted">
                  <th scope="col" className="py-2.5 pl-5 pr-4">Outcome</th>
                  <th scope="col" className="py-2.5 px-4">HTTP status</th>
                  <th scope="col" className="py-2.5 px-4">Signal breakdown</th>
                  <th scope="col" className="py-2.5 px-4">Latency</th>
                  <th scope="col" className="py-2.5 px-4">Trigger</th>
                  <th scope="col" className="py-2.5 px-4">Checked at</th>
                  <th scope="col" className="py-2.5 pl-4 pr-5 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle text-[13px]">
                {checks.map((check, index) => {
                  const checkId = getCheckId(check);
                  const ts = getCheckTimestamp(check);
                  const isSilentBreak =
                    check.httpStatus === 200 && check.contractPassed === false;

                  return (
                    <tr
                      key={checkId || `check-${index}`}
                      className={
                        isSilentBreak
                          ? 'bg-critical/[0.06] hover:bg-critical/[0.1] transition-colors'
                          : 'hover:bg-surface-hover/55 transition-colors'
                      }
                    >
                      <td className="py-3 pl-5 pr-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <CheckOutcomeBadge outcome={check.outcome} />
                          {isSilentBreak && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-critical"
                              title="HTTP 200 succeeded, but contract validation failed!"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              Silent break
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <HttpStatusBadge status={check.httpStatus} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <PassFailPill label="Avail" passed={check.availabilityPassed} />
                          <PassFailPill label="Contract" passed={check.contractPassed} />
                          <PassFailPill label="Assert" passed={check.assertionsPassed} />
                          <PassFailPill label="Latency" passed={check.latencyPassed} />
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] text-text-primary tabular-nums whitespace-nowrap">
                        {formatLatencyCompact(check.latencyMs)}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11.5px] text-text-muted whitespace-nowrap">
                        {check.trigger ?? '—'}
                      </td>
                      <td className="py-3 px-4 text-[12.5px] text-text-muted tabular-nums whitespace-nowrap">
                        {ts ? formatDateTime(ts) : '—'}
                      </td>
                      <td className="py-3 pl-4 pr-5 text-right whitespace-nowrap">
                        {checkId ? (
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              to={`/checks/${encodeURIComponent(checkId)}`}
                              state={{ checkSnapshot: check }}
                            >
                              <span>Inspect</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </Button>
                        ) : (
                          <span className="text-[12px] text-text-faint">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
