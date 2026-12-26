import * as React from 'react';
import { LogOut, RefreshCw, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime, getInitials } from '@/lib/format';
import { useAuth } from './AuthContext';

export function AccountPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [refreshing, setRefreshing] = React.useState(false);
  const [refreshError, setRefreshError] = React.useState<unknown>(null);

  const handleRefresh = async () => {
    setRefreshing(true);
    setRefreshError(null);
    try {
      await refreshUser();
    } catch (err) {
      setRefreshError(err);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account"
        description="Authenticated account details returned by the ContractGuard backend."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void handleRefresh()} loading={refreshing}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh profile</span>
          </Button>
        }
      />

      {refreshError !== null && (
        <Alert
          tone="critical"
          requestId={isApiError(refreshError) ? refreshError.requestId : undefined}
        >
          {getUserFriendlyErrorMessage(refreshError)}
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-canvas text-[14px] font-semibold text-text-primary"
                aria-hidden="true"
              >
                {getInitials(user?.name)}
              </div>
              <div className="min-w-0">
                <CardTitle className="truncate">{user?.name ?? 'Authenticated user'}</CardTitle>
                <CardDescription className="truncate mt-0.5">{user?.email ?? '—'}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <dl className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <dt className="text-[12px] text-text-faint">Account ID</dt>
                <dd className="font-mono text-[12.5px] text-text-primary break-all">
                  {user?.id ?? '—'}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[12px] text-text-faint">Member since</dt>
                <dd className="text-[13.5px] text-text-primary">
                  {user?.createdAt ? formatDateTime(user.createdAt) : 'Not returned in current payload'}
                </dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[12px] text-text-faint">Full name</dt>
                <dd className="text-[13.5px] text-text-primary">{user?.name ?? '—'}</dd>
              </div>
              <div className="space-y-1">
                <dt className="text-[12px] text-text-faint">Email address</dt>
                <dd className="text-[13.5px] text-text-primary break-all">{user?.email ?? '—'}</dd>
              </div>
            </dl>

            <div className="border-t border-border-subtle pt-4 text-[12.5px] text-text-faint">
              Profile editing, password reset, billing, and organization management are not exposed by the current backend API.
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-accent" aria-hidden="true" />
              <CardTitle>Session</CardTitle>
            </div>
            <CardDescription>
              Authentication uses a short-lived Bearer JWT.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-[13px] text-text-muted leading-relaxed">
              Tokens expire after 1 hour and are validated on load. There is no automatic refresh endpoint, so you will be asked to sign in again when your session expires.
            </p>
            <Button variant="danger" className="w-full" onClick={handleSignOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign out</span>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
