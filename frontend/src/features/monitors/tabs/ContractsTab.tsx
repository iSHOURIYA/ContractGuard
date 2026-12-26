import * as React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  FileCode2,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { ContractStatusBadge } from '@/components/status/MonitorBadges';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyButton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import { getContractId, getContractSchema } from '@/lib/api/normalize';
import type { ContractRecord, MonitorDetail } from '@/lib/api/types';
import { formatDateTime } from '@/lib/format';
import {
  useApproveContractMutation,
  useCaptureContractMutation,
  useContractDetailQuery,
  useMonitorContractsQuery,
} from '../queries';

function ContractSchemaInspector({
  contractId,
  initialSchema,
}: {
  contractId: string;
  initialSchema: unknown;
}) {
  const shouldFetch = initialSchema === undefined && Boolean(contractId);
  const { data: detail, isLoading, isError, error } = useContractDetailQuery(
    contractId,
    shouldFetch,
  );

  const schema = initialSchema ?? (detail ? getContractSchema(detail) : undefined);

  if (isLoading) {
    return (
      <div className="p-4 space-y-2">
        <Skeleton className="h-3.5 w-48" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="p-4">
        <EndpointErrorState
          error={error}
          featureName="Contract schema"
          endpointHint={`GET /contracts/${contractId}`}
        />
      </div>
    );
  }

  const displayPayload = schema !== undefined ? schema : detail ?? {};
  const formatted = JSON.stringify(displayPayload, null, 2);

  return (
    <div className="border-t border-border-subtle bg-canvas">
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-border-subtle/70 bg-sidebar/50">
        <span className="text-[12px] font-medium text-text-muted">
          {schema !== undefined ? 'Inferred JSON schema' : 'Contract document'}
        </span>
        <CopyButton value={formatted} label="Copy JSON" size="sm" className="h-7 px-2 text-[11.5px]" />
      </div>
      <pre className="p-4 overflow-x-auto max-h-96 font-mono text-[12px] leading-relaxed text-[#D8E0EF]">
        <code>{formatted}</code>
      </pre>
    </div>
  );
}

export function ContractsTab({ monitor }: { monitor: MonitorDetail }) {
  const { pushToast } = useToast();
  const [expandedId, setExpandedId] = React.useState<string | null>(null);
  const [approveTarget, setApproveTarget] = React.useState<ContractRecord | null>(null);
  const [actionError, setActionError] = React.useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  const {
    data: contracts,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useMonitorContractsQuery(monitor._id);

  const captureMutation = useCaptureContractMutation(monitor._id);
  const approveMutation = useApproveContractMutation(monitor._id);
  const isArchived = monitor.state.toUpperCase() === 'ARCHIVED';

  const handleCapture = async () => {
    if (captureMutation.isPending || isArchived) return;
    setActionError(null);
    try {
      const captured = await captureMutation.mutateAsync();
      const capturedId = getContractId(captured);
      if (capturedId) setExpandedId(capturedId);
      pushToast({
        tone: 'success',
        title: 'Draft contract captured',
        description: 'Captured response schema as DRAFT. Active contract was not changed.',
      });
    } catch (err) {
      setActionError({
        message: getUserFriendlyErrorMessage(err, 'Could not capture contract candidate.'),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  const handleApproveConfirm = async () => {
    if (!approveTarget || approveMutation.isPending) return;
    const targetId = getContractId(approveTarget);
    if (!targetId) return;
    setActionError(null);
    try {
      await approveMutation.mutateAsync(targetId);
      pushToast({
        tone: 'success',
        title: 'Contract approved & monitor activated',
        description:
          'Previous approved version was superseded and monitoring is now scheduled.',
      });
      setApproveTarget(null);
    } catch (err) {
      setActionError({
        message: getUserFriendlyErrorMessage(err, 'Could not approve contract.'),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
      setApproveTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle>Contract baselines</CardTitle>
            <CardDescription>
              Capture a live GET response to infer a DRAFT JSON schema. Approving a contract supersedes the previous version and activates the monitor immediately.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => void refetch()}
              loading={isFetching && !isLoading}
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            {!isArchived && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => void handleCapture()}
                loading={captureMutation.isPending}
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{captureMutation.isPending ? 'Capturing…' : 'Capture contract'}</span>
              </Button>
            )}
          </div>
        </CardHeader>

        {actionError && (
          <div className="px-5 pt-4">
            <Alert tone="critical" requestId={actionError.requestId}>
              {actionError.message}
            </Alert>
          </div>
        )}

        <CardContent className="pt-4">
          {isLoading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : isError ? (
            <EndpointErrorState
              error={error}
              featureName="Contracts"
              endpointHint={`GET /monitors/${monitor._id}/contracts`}
              onRetry={() => void refetch()}
            />
          ) : !contracts || contracts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border-subtle bg-canvas/50 px-5 py-10 text-center space-y-3">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md border border-border-subtle bg-surface text-accent">
                <FileCode2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1 max-w-md mx-auto">
                <p className="text-[14.5px] font-medium text-text-primary">
                  No contracts captured yet
                </p>
                <p className="text-[13px] text-text-muted leading-relaxed">
                  Capture a baseline from your endpoint&apos;s current GET response. Capturing always saves a DRAFT contract without changing active monitoring.
                </p>
              </div>
              {!isArchived && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => void handleCapture()}
                  loading={captureMutation.isPending}
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Capture draft contract</span>
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {contracts.map((contract, idx) => {
                const contractId = getContractId(contract) || `contract-${idx}`;
                const isExpanded = expandedId === contractId;
                const isDraft = contract.status.toUpperCase() === 'DRAFT';
                const isActive =
                  Boolean(monitor.activeContractId) &&
                  getContractId(contract) === monitor.activeContractId;
                const schema = getContractSchema(contract);
                const timestamp = contract.capturedAt ?? contract.createdAt;

                return (
                  <div
                    key={contractId}
                    className="rounded-lg border border-border-subtle bg-canvas/60 overflow-hidden"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : contractId)
                        }
                        className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                        aria-expanded={isExpanded}
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-4 w-4 text-text-muted shrink-0 mt-0.5" aria-hidden="true" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-text-muted shrink-0 mt-0.5" aria-hidden="true" />
                        )}
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[13.5px] font-medium text-text-primary">
                              {typeof contract.version === 'number'
                                ? `Version ${contract.version}`
                                : `Contract #${contracts.length - idx}`}
                            </span>
                            <ContractStatusBadge status={contract.status} />
                            {isActive && (
                              <span className="text-[11.5px] font-medium text-success">
                                Current active
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px] text-text-faint">
                            {timestamp && <span>Captured {formatDateTime(timestamp)}</span>}
                            {contract.approvedAt && (
                              <span>Approved {formatDateTime(contract.approvedAt)}</span>
                            )}
                            <span className="font-mono truncate">{contractId}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setExpandedId(isExpanded ? null : contractId)}
                        >
                          {isExpanded ? 'Hide schema' : 'Inspect schema'}
                        </Button>
                        {isDraft && !isArchived && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => setApproveTarget(contract)}
                            disabled={approveMutation.isPending}
                          >
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Approve</span>
                          </Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <ContractSchemaInspector
                        contractId={getContractId(contract)}
                        initialSchema={schema}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(approveTarget)}
        onOpenChange={(open) => {
          if (approveMutation.isPending) return;
          if (!open) setApproveTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve contract &amp; activate monitor?</DialogTitle>
            <DialogDescription>
              Approval runs in a MongoDB transaction. This draft becomes{' '}
              <code className="font-mono text-[12px] text-text-primary">APPROVED</code>, any previously approved version becomes{' '}
              <code className="font-mono text-[12px] text-text-primary">SUPERSEDED</code>, and{' '}
              <strong className="text-text-primary">{monitor.name}</strong> becomes{' '}
              <code className="font-mono text-[12px] text-text-primary">ACTIVE</code> with immediate scheduling.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="secondary"
              onClick={() => setApproveTarget(null)}
              disabled={approveMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => void handleApproveConfirm()}
              loading={approveMutation.isPending}
            >
              {approveMutation.isPending ? 'Approving…' : 'Approve & activate'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
