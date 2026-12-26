import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { EndpointErrorState } from '@/components/status/EndpointErrorState';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  ASSERTION_OPERATORS,
  type AssertionOperator,
  type ExpectedValueType,
} from '@/lib/assertions';
import type { MonitorAssertion, MonitorDetail } from '@/lib/api/types';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { MonitorFormFields } from './MonitorFormFields';
import { useMonitorDetailQuery, useUpdateMonitorMutation } from './queries';
import {
  createMonitorFormSchema,
  toCreateMonitorPayload,
  type AssertionDraft,
  type CreateMonitorFormValues,
} from './schemas';

function assertionToDraft(rule: MonitorAssertion): AssertionDraft {
  const operator = ASSERTION_OPERATORS.includes(rule.operator as AssertionOperator)
    ? (rule.operator as AssertionOperator)
    : 'EQUALS';

  let valueType: ExpectedValueType = 'string';
  let expectedRaw = '';

  if (operator === 'EXISTS') {
    valueType = 'string';
    expectedRaw = '';
  } else if (operator === 'IN' || Array.isArray(rule.expected)) {
    valueType = 'json';
    expectedRaw = JSON.stringify(rule.expected ?? []);
  } else if (typeof rule.expected === 'boolean') {
    valueType = 'boolean';
    expectedRaw = String(rule.expected);
  } else if (typeof rule.expected === 'number') {
    valueType = 'number';
    expectedRaw = String(rule.expected);
  } else if (rule.expected === null) {
    valueType = 'null';
    expectedRaw = 'null';
  } else if (typeof rule.expected === 'object' && rule.expected !== undefined) {
    valueType = 'json';
    expectedRaw = JSON.stringify(rule.expected);
  } else {
    valueType = 'string';
    expectedRaw = typeof rule.expected === 'string' ? rule.expected : '';
  }

  return {
    id: rule.id,
    path: rule.path,
    operator,
    valueType,
    expectedRaw,
  };
}

function monitorToFormValues(monitor: MonitorDetail): CreateMonitorFormValues {
  return {
    name: monitor.name,
    description: monitor.description ?? '',
    request: {
      url: monitor.request.url,
      method: 'GET',
    },
    config: {
      intervalSeconds: monitor.config.intervalSeconds,
      timeoutMs: monitor.config.timeoutMs,
      latencyThresholdMs: monitor.config.latencyThresholdMs,
      expectedStatusCode: monitor.config.expectedStatusCode,
      failureThreshold: monitor.config.failureThreshold,
      recoveryThreshold: monitor.config.recoveryThreshold,
    },
    assertions: (monitor.assertions ?? []).map(assertionToDraft),
  };
}

export function EditMonitorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { pushToast } = useToast();

  const { data: monitor, isLoading, isError, error, refetch } = useMonitorDetailQuery(id);
  const mutation = useUpdateMonitorMutation(id ?? '');

  const [serverError, setServerError] = React.useState<{
    message: string;
    details: string[];
    requestId?: string;
  } | null>(null);

  const form = useForm<CreateMonitorFormValues>({
    resolver: zodResolver(createMonitorFormSchema),
    mode: 'onSubmit',
  });

  const hydratedIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (monitor && hydratedIdRef.current !== monitor._id) {
      form.reset(monitorToFormValues(monitor));
      hydratedIdRef.current = monitor._id;
    }
  }, [monitor, form]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !monitor || !id) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Edit monitor"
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

  const isBusy = mutation.isPending;

  const onSubmit = async (values: CreateMonitorFormValues) => {
    if (isBusy) return;
    setServerError(null);
    const full = toCreateMonitorPayload(values);

    // Send the clean subset object expected by PATCH /monitors/:id.
    try {
      const updated = await mutation.mutateAsync({
        name: full.name,
        description: full.description ?? '',
        request: full.request,
        config: full.config,
        assertions: full.assertions,
      });
      pushToast({
        tone: 'success',
        title: 'Monitor updated',
        description: `Saved changes to "${updated.name}".`,
      });
      navigate(`/monitors/${encodeURIComponent(id)}`, { replace: true });
    } catch (err) {
      setServerError({
        message: getUserFriendlyErrorMessage(err, 'Could not update monitor.'),
        details: isApiError(err) ? formatValidationDetails(err.details) : [],
        requestId: isApiError(err) ? err.requestId : undefined,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={`Edit ${monitor.name}`}
        description="Update endpoint settings, policy thresholds, or assertion rules via PATCH /monitors/:id."
        actions={
          <Button asChild variant="secondary" size="sm">
            <Link to={`/monitors/${encodeURIComponent(id)}`}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to detail</span>
            </Link>
          </Button>
        }
      />

      {serverError && (
        <Alert tone="critical" title="Update failed" requestId={serverError.requestId}>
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

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 rounded-lg border border-border-subtle bg-sidebar px-5 py-4">
          <Button asChild variant="secondary" disabled={isBusy}>
            <Link to={`/monitors/${encodeURIComponent(id)}`}>Cancel</Link>
          </Button>
          <Button type="submit" variant="primary" loading={isBusy}>
            {isBusy ? 'Saving changes…' : 'Save changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
