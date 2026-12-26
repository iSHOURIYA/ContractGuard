import * as React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Code2,
  Gauge,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import {
  CheckOutcomeBadge,
  HttpStatusBadge,
} from '@/components/status/MonitorBadges';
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
import { useCheckDetailQuery } from '@/features/monitors/queries';
import { formatExpectedValue } from '@/lib/assertions';
import { getCheckTimestamp } from '@/lib/api/normalize';
import type { CheckResult, CheckViolation } from '@/lib/api/types';
import {
  formatBytes,
  formatDateTime,
  formatLatencyCompact,
} from '@/lib/format';

function SignalCard({
  label,
  passed,
  icon: Icon,
  detail,
}: {
  label: string;
  passed: boolean | null | undefined;
  icon: typeof Activity;
  detail: string;
}) {
  const borderTone =
    passed === true
      ? 'border-success/30 bg-success/[0.06]'
      : passed === false
        ? 'border-critical/40 bg-critical/[0.08]'
        : 'border-border-subtle bg-canvas/60';
  const statusIcon =
    passed === true ? (
      <CheckCircle2 className="h-4.5 w-4.5 text-success shrink-0" aria-hidden="true" />
    ) : passed === false ? (
      <XCircle className="h-4.5 w-4.5 text-critical shrink-0" aria-hidden="true" />
    ) : (
      <Icon className="h-4.5 w-4.5 text-text-faint shrink-0" aria-hidden="true" />
    );

  return (
    <div className={`rounded-lg border p-4 space-y-1.5 ${borderTone}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-text-primary">{label}</span>
        {statusIcon}
      </div>
      <p className="font-mono text-[13px] font-semibold text-text-primary">
        {passed === true ? 'Passed' : passed === false ? 'Failed' : 'Not evaluated'}
      </p>
      <p className="text-[12px] text-text-muted">{detail}</p>
    </div>
  );
}

function ViolationCard({ violation, index }: { violation: CheckViolation; index: number }) {
  const pointer = violation.path ?? violation.pointer;
  const code = violation.code ?? violation.type;
  const observed = violation.observed !== undefined ? violation.observed : violation.actual;
  const severity = violation.severity?.toUpperCase();
  const severityTone =
    severity === 'CRITICAL' || severity === 'HIGH'
      ? 'critical'
      : severity === 'WARNING' || severity === 'MEDIUM'
        ? 'warning'
        : 'neutral';

  return (
    <div className="rounded-lg border border-critical/30 bg-canvas/80 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="critical" className="font-mono text-[11px]">
            {code ?? `VIOLATION_${index + 1}`}
          </Badge>
          {severity && <Badge tone={severityTone}>{severity}</Badge>}
          {violation.ruleId && (
            <span className="font-mono text-[11.5px] text-text-faint">
              rule: {violation.ruleId}
            </span>
          )}
        </div>
        {pointer && (
          <code className="font-mono text-[12.5px] text-text-primary bg-surface border border-border-subtle px-2 py-0.5 rounded">
            {pointer}
          </code>
        )}
      </div>

      {violation.message && (
        <p className="text-[13.5px] text-text-primary leading-relaxed">
          {violation.message}
        </p>
      )}

      {(violation.expected !== undefined || observed !== undefined) && (
        <div className="grid gap-3 sm:grid-cols-2 font-mono text-[12px]">
          <div className="rounded-md border border-success/25 bg-success/[0.06] px-3 py-2 space-y-0.5">
            <span className="font-sans text-[11px] font-medium text-success block">
              Expected
            </span>
            <span className="text-text-primary break-all">
              {formatExpectedValue(violation.expected)}
            </span>
          </div>
          <div className="rounded-md border border-critical/30 bg-critical/[0.06] px-3 py-2 space-y-0.5">
            <span className="font-sans text-[11px] font-medium text-critical block">
              Observed
            </span>
            <span className="text-text-primary break-all">
              {formatExpectedValue(observed)}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Flagship ContractGuard investigation view: makes a silent HTTP 200 contract
 * failure unmistakable while surfacing structured violation evidence.
 */
export function CheckDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [showRaw, setShowRaw] = React.useState(false);

  const snapshot =
    location.state &&
    typeof location.state === 'object' &&
    'checkSnapshot' in location.state
      ? ((location.state as { checkSnapshot?: CheckResult }).checkSnapshot ?? null)
      : null;

  const {
    data: fetchedCheck,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useCheckDetailQuery(id);

  const check = fetchedCheck ?? snapshot;

  if (isLoading && !snapshot) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-24 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-28 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if ((isError && !snapshot) || !check) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Check investigation"
          actions={
            <Button asChild variant="secondary" size="sm">
              <Link to="/monitors">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Monitors</span>
              </Link>
            </Button>
          }
        />
        <EndpointErrorState
          error={error}
          featureName="Check detail"
          endpointHint={`GET /checks/${id ?? ':id'}`}
          onRetry={() => void refetch()}
        />
      </div>
    );
  }

  const isSilentBreak = check.httpStatus === 200 && check.contractPassed === false;
  const violations = Array.isArray(check.violations) ? check.violations : [];
  const checkedAt = getCheckTimestamp(check);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Check investigation"
        badges={
          <>
            <CheckOutcomeBadge outcome={check.outcome} />
            <HttpStatusBadge status={check.httpStatus} />
          </>
        }
        description={
          check.runId ? (
            <span className="font-mono text-[12.5px]">runId: {check.runId}</span>
          ) : undefined
        }
        actions={
          <>
            {check.monitorId && (
              <Button asChild variant="secondary" size="sm">
                <Link to={`/monitors/${encodeURIComponent(check.monitorId)}`}>
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to monitor</span>
                </Link>
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              loading={isFetching}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          </>
        }
      />

      {/* Signature ContractGuard split banner */}
      {isSilentBreak && (
        <div
          role="alert"
          className="rounded-lg border border-critical/45 bg-critical/[0.08] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-6 w-6 text-critical shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-[15.5px] font-semibold text-text-primary">
                HTTP 200 succeeded, but contract validation failed
              </p>
              <p className="text-[13.5px] text-text-muted leading-relaxed">
                Standard uptime monitors would report this endpoint as healthy. ContractGuard detected{' '}
                {violations.length > 0
                  ? `${violations.length} contract ${violations.length === 1 ? 'violation' : 'violations'}`
                  : 'a response schema mismatch'}{' '}
                despite a 200 OK response.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Badge tone="success" className="font-mono text-[12px] py-1 px-2.5">
              HTTP 200 OK
            </Badge>
            <span className="text-text-faint text-[13px]">vs.</span>
            <Badge tone="critical" className="font-mono text-[12px] py-1 px-2.5">
              Contract FAIL
            </Badge>
          </div>
        </div>
      )}

      {!isSilentBreak && check.errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-critical/35 bg-critical/10 px-4 py-3.5 flex items-start gap-2.5 text-[13.5px]"
        >
          <AlertTriangle className="h-4.5 w-4.5 text-critical shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            {check.errorCode && (
              <p className="font-mono text-[12px] text-critical">{check.errorCode}</p>
            )}
            <p className="text-text-primary">{check.errorMessage}</p>
          </div>
        </div>
      )}

      {/* Four signal breakdown cards */}
      <section aria-label="Check evaluation breakdown" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SignalCard
          label="Availability"
          passed={check.availabilityPassed}
          icon={Activity}
          detail={
            check.httpStatus !== null && check.httpStatus !== undefined
              ? `Returned HTTP ${check.httpStatus}`
              : 'HTTP response reachability'
          }
        />
        <SignalCard
          label="Contract schema"
          passed={check.contractPassed}
          icon={ShieldCheck}
          detail="Comparison against approved contract"
        />
        <SignalCard
          label="Assertions"
          passed={check.assertionsPassed}
          icon={Code2}
          detail="JSON Pointer rule evaluation"
        />
        <SignalCard
          label="Latency"
          passed={check.latencyPassed}
          icon={Gauge}
          detail={
            check.latencyMs !== null && check.latencyMs !== undefined
              ? `Measured ${formatLatencyCompact(check.latencyMs)}`
              : 'Latency budget comparison'
          }
        />
      </section>

      {/* Metadata strip */}
      <Card>
        <CardContent className="p-5">
          <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 text-[13px]">
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Latency</dt>
              <dd className="font-mono text-[14px] font-medium text-text-primary tabular-nums">
                {formatLatencyCompact(check.latencyMs)}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Response size</dt>
              <dd className="font-mono text-[14px] font-medium text-text-primary tabular-nums">
                {formatBytes(check.responseSizeBytes)}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Trigger</dt>
              <dd className="font-mono text-[13px] text-text-primary">
                {check.trigger ?? '—'}
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Checked at</dt>
              <dd className="text-text-primary flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-text-faint shrink-0" aria-hidden="true" />
                <span>{checkedAt ? formatDateTime(checkedAt) : '—'}</span>
              </dd>
            </div>
            <div className="space-y-0.5">
              <dt className="text-[12px] text-text-faint">Run ID</dt>
              <dd className="flex items-center gap-1.5 min-w-0">
                <code className="font-mono text-[12px] text-text-muted truncate">
                  {check.runId ?? id ?? '—'}
                </code>
                {(check.runId ?? id) && (
                  <CopyButton
                    value={check.runId ?? id ?? ''}
                    label="Copy"
                    size="sm"
                    className="h-6 px-1.5 text-[11px]"
                  />
                )}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* Violations */}
      <Card>
        <CardHeader>
          <CardTitle>Violation evidence</CardTitle>
          <CardDescription>
            {violations.length === 0
              ? 'No contract or assertion violations were recorded for this check. Raw response bodies are never stored.'
              : `${violations.length} recorded ${violations.length === 1 ? 'violation' : 'violations'}. Raw response bodies are never stored.`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {violations.length === 0 ? (
            <div className="rounded-md border border-dashed border-border-subtle bg-canvas/50 px-5 py-8 text-center text-[13.5px] text-text-muted">
              No violations reported for this check run.
            </div>
          ) : (
            <div className="space-y-3">
              {violations.map((v, i) => (
                <ViolationCard key={`${v.code ?? 'v'}-${v.path ?? i}-${i}`} violation={v} index={i} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Optional raw JSON toggle for forward compatibility with new backend fields */}
      <div className="space-y-2">
        <Button variant="ghost" size="sm" onClick={() => setShowRaw((prev) => !prev)}>
          {showRaw ? 'Hide raw check payload' : 'Inspect raw check payload'}
        </Button>
        {showRaw && (
          <div className="rounded-lg border border-border-subtle bg-canvas overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-border-subtle bg-sidebar/50">
              <span className="font-mono text-[11.5px] text-text-muted">
                GET /checks/{id}
              </span>
              <CopyButton value={JSON.stringify(check, null, 2)} label="Copy JSON" size="sm" />
            </div>
            <pre className="p-4 overflow-x-auto max-h-96 font-mono text-[12px] leading-relaxed text-[#D8E0EF]">
              <code>{JSON.stringify(check, null, 2)}</code>
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
