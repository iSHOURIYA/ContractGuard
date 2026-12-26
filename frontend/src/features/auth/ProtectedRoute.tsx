import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { RefreshCw, ServerOff } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { useAuth } from './AuthContext';

export function ProtectedRoute() {
  const { status, restoreError, retrySessionRestore, logout } = useAuth();
  const location = useLocation();

  if (status === 'initializing') {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="flex justify-center">
            <Logo size="md" />
          </div>
          <div className="rounded-lg border border-border-subtle bg-surface p-5 space-y-3 text-left">
            <p className="text-[13.5px] font-medium text-text-primary">
              Verifying session…
            </p>
            <Skeleton className="h-3 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (status === 'service_unavailable') {
    const requestId = isApiError(restoreError) ? restoreError.requestId : undefined;
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-lg border border-border-subtle bg-surface p-6 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-critical/30 bg-critical/10 text-critical">
              <ServerOff className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-[17px] font-semibold text-text-primary">
                Backend temporarily unavailable
              </h1>
              <p className="text-[13px] text-text-muted">
                ContractGuard could not validate your session right now.
              </p>
            </div>
          </div>

          <Alert tone="critical" requestId={requestId}>
            {getUserFriendlyErrorMessage(restoreError)}
          </Alert>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="primary" onClick={retrySessionRestore}>
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry connection</span>
            </Button>
            <Button variant="secondary" onClick={() => logout()}>
              Sign out
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  return <Outlet />;
}
