import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Info } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { MonitorFormFields } from './MonitorFormFields';
import { useCreateMonitorMutation } from './queries';
import {
  DEFAULT_CREATE_MONITOR_VALUES,
  createMonitorFormSchema,
  toCreateMonitorPayload,
  type CreateMonitorFormValues,
} from './schemas';

export function CreateMonitorPage() {
  const navigate = useNavigate();
  const mutation = useCreateMonitorMutation();
  const { pushToast } = useToast();
  const [serverError, setServerError] = React.useState<{
    message: string;
    details: string[];
    requestId?: string;
  } | null>(null);

  const form = useForm<CreateMonitorFormValues>({
    resolver: zodResolver(createMonitorFormSchema),
    defaultValues: DEFAULT_CREATE_MONITOR_VALUES,
    mode: 'onSubmit',
  });

  const isBusy = mutation.isPending;

  const onSubmit = async (values: CreateMonitorFormValues) => {
    if (isBusy) return;
    setServerError(null);
    const payload = toCreateMonitorPayload(values);
    try {
      const created = await mutation.mutateAsync(payload);
      pushToast({
        tone: 'success',
        title: 'Draft monitor created',
        description: `"${created.name}" was saved as DRAFT with UNKNOWN health.`,
      });
      navigate(`/monitors/${encodeURIComponent(created._id)}`, {
        replace: true,
        state: { createdDraft: true },
      });
    } catch (err) {
      setServerError({
        message: getUserFriendlyErrorMessage(err, 'Could not create monitor.'),
        details: isApiError(err) ? formatValidationDetails(err.details) : [],
        requestId: isApiError(err) ? err.requestId : undefined,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="New monitor"
        description="Define an HTTP GET endpoint, monitoring policy thresholds, and optional JSON Pointer assertions."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to="/monitors">
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to monitors</span>
            </Link>
          </Button>
        }
      />

      <Alert tone="info" title="Saving creates a DRAFT monitor">
        New monitors start with lifecycle state{' '}
        <strong className="font-mono text-[12px] text-text-primary">DRAFT</strong> and{' '}
        <strong className="font-mono text-[12px] text-text-primary">UNKNOWN</strong> health. Once created, capture and approve a contract baseline to activate monitoring.
      </Alert>

      {serverError && (
        <Alert tone="critical" title="Monitor could not be saved" requestId={serverError.requestId}>
          <p className="text-text-primary">{serverError.message}</p>
          {serverError.details.length > 0 && (
            <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-[12.5px]">
              {serverError.details.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <MonitorFormFields form={form} />

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border-subtle bg-sidebar px-5 py-4">
          <p className="flex items-center gap-2 text-[12.5px] text-text-faint">
            <Info className="h-4 w-4 shrink-0 text-text-faint" aria-hidden="true" />
            <span>You can edit configuration later via PATCH /monitors/:id once deployed.</span>
          </p>
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <Button asChild variant="secondary" disabled={isBusy}>
              <Link to="/monitors">Cancel</Link>
            </Button>
            <Button type="submit" variant="primary" loading={isBusy}>
              {isBusy ? 'Saving draft…' : 'Create draft monitor'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
