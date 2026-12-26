import * as React from 'react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { getUserFriendlyErrorMessage, isApiError } from '@/lib/api/errors';
import { useArchiveMonitorMutation } from './queries';

interface ArchiveMonitorDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  monitor: { _id: string; name: string } | null;
  onArchived?: (archivedId: string) => void;
}

export function ArchiveMonitorDialog({
  open,
  onOpenChange,
  monitor,
  onArchived,
}: ArchiveMonitorDialogProps) {
  const mutation = useArchiveMonitorMutation();
  const { pushToast } = useToast();
  const [serverError, setServerError] = React.useState<{
    message: string;
    requestId?: string;
  } | null>(null);

  React.useEffect(() => {
    if (!open) {
      setServerError(null);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!monitor || mutation.isPending) return;
    setServerError(null);
    try {
      await mutation.mutateAsync(monitor._id);
      pushToast({
        tone: 'success',
        title: 'Monitor archived',
        description: `"${monitor.name}" has been moved to ARCHIVED and removed from active lists.`,
      });
      onOpenChange(false);
      onArchived?.(monitor._id);
    } catch (err) {
      setServerError({
        message: getUserFriendlyErrorMessage(err, 'Failed to archive monitor.'),
        requestId: isApiError(err) ? err.requestId : undefined,
      });
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (mutation.isPending) return;
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Archive monitor?</DialogTitle>
          <DialogDescription>
            This soft-deletes{' '}
            <span className="font-medium text-text-primary">
              {monitor?.name ?? 'this monitor'}
            </span>
            . Its lifecycle state will change to{' '}
            <span className="font-mono text-[12px] text-text-primary">ARCHIVED</span>{' '}
            and it will be excluded from the monitors list.
          </DialogDescription>
        </DialogHeader>

        {serverError && (
          <Alert
            tone="critical"
            requestId={serverError.requestId}
            className="mt-4"
          >
            {serverError.message}
          </Alert>
        )}

        <DialogFooter>
          <Button
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={mutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => void handleConfirm()}
            loading={mutation.isPending}
          >
            {mutation.isPending ? 'Archiving…' : 'Archive monitor'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
