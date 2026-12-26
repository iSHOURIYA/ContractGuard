import { CheckCircle2, Database, RefreshCw, Server, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  useHealthLiveQuery,
  useHealthReadyQuery,
} from '@/features/monitors/queries';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';

function StatusRow({
  icon: Icon,
  label,
  endpoint,
  isLoading,
  isError,
  error,
  statusText,
}: {
  icon: typeof Server;
  label: string;
  endpoint: string;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  statusText?: string;
}) {
  const isHealthy = !isLoading && !isError && Boolean(statusText);
  const errorStatus = isApiError(error) ? error.status : undefined;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon className="h-4 w-4 text-text-faint shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[13.5px] font-medium text-text-primary">{label}</p>
          <p className="text-[12px] font-mono text-text-faint truncate">{endpoint}</p>
          {isError && (
            <p className="mt-1 text-[12px] text-critical leading-snug">
              {errorStatus === 503
                ? 'MongoDB unavailable (HTTP 503)'
                : errorStatus === 401
                  ? 'Backend returned HTTP 401 on this public health endpoint (check auth middleware order).'
                  : getUserFriendlyErrorMessage(error, 'Service check failed.')}
            </p>
          )}
        </div>
      </div>

      <div className="shrink-0 sm:pl-3">
        {isLoading ? (
          <Skeleton className="h-5 w-16" />
        ) : isHealthy ? (
          <Badge tone="success">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            <span className="capitalize">{statusText}</span>
          </Badge>
        ) : (
          <Badge tone={errorStatus === 401 ? 'warning' : 'critical'}>
            <XCircle className="h-3 w-3" aria-hidden="true" />
            <span>
              {errorStatus === 503
                ? 'Unavailable'
                : errorStatus === 401
                  ? 'Auth required'
                  : 'Unreachable'}
            </span>
          </Badge>
        )}
      </div>
    </div>
  );
}

export function ServiceHealthPanel() {
  const live = useHealthLiveQuery();
  const ready = useHealthReadyQuery();
  const isFetching = live.isFetching || ready.isFetching;

  const handleRefresh = () => {
    void live.refetch();
    void ready.refetch();
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div className="min-w-0">
          <CardTitle>ContractGuard service health</CardTitle>
          <CardDescription>
            Status of the ContractGuard API process and MongoDB database — not your monitored endpoints.
          </CardDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={handleRefresh}
          disabled={isFetching}
          aria-label="Refresh ContractGuard service health"
        >
          <RefreshCw
            className={isFetching ? 'h-4 w-4 animate-spin text-text-muted' : 'h-4 w-4 text-text-muted'}
            aria-hidden="true"
          />
        </Button>
      </CardHeader>
      <CardContent className="divide-y divide-border-subtle">
        <StatusRow
          icon={Server}
          label="API process liveness"
          endpoint="GET /health/live"
          isLoading={live.isLoading}
          isError={live.isError}
          error={live.error}
          statusText={live.data?.status}
        />
        <StatusRow
          icon={Database}
          label="Database readiness"
          endpoint="GET /health/ready"
          isLoading={ready.isLoading}
          isError={ready.isError}
          error={ready.error}
          statusText={ready.data?.status}
        />
      </CardContent>
    </Card>
  );
}
