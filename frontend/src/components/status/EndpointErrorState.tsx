import { Clock, RefreshCw } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
  isRouteNotDeployedError,
} from '@/lib/api/errors';

interface EndpointQueryStateProps {
  error: unknown;
  featureName: string;
  endpointHint: string;
  onRetry?: () => void;
}

/**
 * Renders an honest state when a newly documented endpoint returns 404 NOT_FOUND
 * (backend not yet deployed), or a retryable error alert for other failures.
 */
export function EndpointErrorState({
  error,
  featureName,
  endpointHint,
  onRetry,
}: EndpointQueryStateProps) {
  if (isRouteNotDeployedError(error)) {
    return (
      <div className="rounded-lg border border-dashed border-border-strong bg-canvas/55 px-5 py-7 text-center space-y-2.5">
        <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-warning/25 bg-warning/10 text-warning">
          <Clock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-1 max-w-md mx-auto">
          <p className="text-[14.5px] font-medium text-text-primary">
            {featureName} endpoint not deployed yet
          </p>
          <p className="text-[13px] text-text-muted leading-relaxed">
            The backend returned <code className="font-mono text-[12px] text-text-primary">404 NOT_FOUND</code> for{' '}
            <code className="font-mono text-[12px] text-text-primary">{endpointHint}</code>. Deploy the updated backend release to enable this view.
          </p>
        </div>
        {onRetry && (
          <div className="pt-1">
            <Button variant="secondary" size="sm" onClick={onRetry}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          </div>
        )}
      </div>
    );
  }

  const details = isApiError(error) ? formatValidationDetails(error.details) : [];
  const requestId = isApiError(error) ? error.requestId : undefined;

  return (
    <Alert
      tone="critical"
      title={`Could not load ${featureName.toLowerCase()}`}
      requestId={requestId}
      actions={
        onRetry ? (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      <p>{getUserFriendlyErrorMessage(error)}</p>
      {details.length > 0 && (
        <ul className="mt-1.5 list-disc pl-4 text-[12.5px]">
          {details.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </Alert>
  );
}
