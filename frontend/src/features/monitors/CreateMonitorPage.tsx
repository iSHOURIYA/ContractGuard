import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Info } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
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
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { AssertionEditor } from './AssertionEditor';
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

  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors },
  } = form;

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
        New monitors start with lifecycle state <strong className="font-mono text-[12px] text-text-primary">DRAFT</strong> and{' '}
        <strong className="font-mono text-[12px] text-text-primary">UNKNOWN</strong> health. Scheduled checks are not executed in the current backend deployment.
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

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        {/* Section 1: Endpoint */}
        <Card>
          <CardHeader>
            <CardTitle>Endpoint</CardTitle>
            <CardDescription>
              Identify the target HTTP resource this monitor configuration describes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="monitor-name" required>
                Monitor name
              </Label>
              <Input
                id="monitor-name"
                placeholder="Payment API"
                hasError={Boolean(errors.name)}
                {...register('name')}
              />
              {errors.name ? (
                <p className="text-[12px] text-critical">{errors.name.message}</p>
              ) : (
                <p className="text-[12px] text-text-faint">1–150 characters.</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="monitor-description">Description</Label>
              <Textarea
                id="monitor-description"
                placeholder="Production payment health endpoint"
                hasError={Boolean(errors.description)}
                {...register('description')}
              />
              {errors.description ? (
                <p className="text-[12px] text-critical">{errors.description.message}</p>
              ) : (
                <p className="text-[12px] text-text-faint">Optional, up to 1,000 characters.</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
              <div className="space-y-1.5">
                <Label htmlFor="monitor-method">Method</Label>
                <div
                  id="monitor-method"
                  aria-label="HTTP method GET (read-only)"
                  className="flex h-9 items-center justify-between rounded-md border border-border-subtle bg-surface/70 px-3 font-mono text-[12.5px] font-medium text-[#B4B5FA]"
                >
                  <span>GET</span>
                  <span className="font-sans text-[10.5px] text-text-faint">only</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="monitor-url" required>
                  Endpoint URL
                </Label>
                <Input
                  id="monitor-url"
                  type="url"
                  monospace
                  placeholder="https://api.example.com/payments/health"
                  hasError={Boolean(errors.request?.url)}
                  {...register('request.url')}
                />
                {errors.request?.url ? (
                  <p className="text-[12px] text-critical">{errors.request.url.message}</p>
                ) : (
                  <p className="text-[12px] text-text-faint">
                    Include http:// or https://.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Section 2: Monitoring Policy */}
        <Card>
          <CardHeader>
            <CardTitle>Monitoring policy</CardTitle>
            <CardDescription>
              Stored timing, HTTP status, latency, and state-transition thresholds for future check execution.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cfg-interval" required>
                Check interval (seconds)
              </Label>
              <Input
                id="cfg-interval"
                type="number"
                step={1}
                min={30}
                max={86400}
                monospace
                hasError={Boolean(errors.config?.intervalSeconds)}
                {...register('config.intervalSeconds')}
              />
              {errors.config?.intervalSeconds ? (
                <p className="text-[12px] text-critical">
                  {errors.config.intervalSeconds.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Integer 30–86400 s (default 60)</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-timeout" required>
                Request timeout (ms)
              </Label>
              <Input
                id="cfg-timeout"
                type="number"
                step={1}
                min={100}
                max={120000}
                monospace
                hasError={Boolean(errors.config?.timeoutMs)}
                {...register('config.timeoutMs')}
              />
              {errors.config?.timeoutMs ? (
                <p className="text-[12px] text-critical">
                  {errors.config.timeoutMs.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Integer 100–120000 ms (default 5000)</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-latency" required>
                Latency threshold (ms)
              </Label>
              <Input
                id="cfg-latency"
                type="number"
                step={1}
                min={1}
                max={120000}
                monospace
                hasError={Boolean(errors.config?.latencyThresholdMs)}
                {...register('config.latencyThresholdMs')}
              />
              {errors.config?.latencyThresholdMs ? (
                <p className="text-[12px] text-critical">
                  {errors.config.latencyThresholdMs.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Integer 1–120000 ms (default 1500)</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-status" required>
                Expected HTTP status
              </Label>
              <Input
                id="cfg-status"
                type="number"
                step={1}
                min={100}
                max={599}
                monospace
                hasError={Boolean(errors.config?.expectedStatusCode)}
                {...register('config.expectedStatusCode')}
              />
              {errors.config?.expectedStatusCode ? (
                <p className="text-[12px] text-critical">
                  {errors.config.expectedStatusCode.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Integer 100–599 (default 200)</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-failure" required>
                Failure threshold (checks)
              </Label>
              <Input
                id="cfg-failure"
                type="number"
                step={1}
                min={1}
                max={100}
                monospace
                hasError={Boolean(errors.config?.failureThreshold)}
                {...register('config.failureThreshold')}
              />
              {errors.config?.failureThreshold ? (
                <p className="text-[12px] text-critical">
                  {errors.config.failureThreshold.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Consecutive failures, 1–100 (default 2)</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cfg-recovery" required>
                Recovery threshold (checks)
              </Label>
              <Input
                id="cfg-recovery"
                type="number"
                step={1}
                min={1}
                max={100}
                monospace
                hasError={Boolean(errors.config?.recoveryThreshold)}
                {...register('config.recoveryThreshold')}
              />
              {errors.config?.recoveryThreshold ? (
                <p className="text-[12px] text-critical">
                  {errors.config.recoveryThreshold.message}
                </p>
              ) : (
                <p className="text-[12px] text-text-faint">Consecutive successes, 1–100 (default 2)</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Section 3: Assertions */}
        <Card>
          <CardHeader>
            <CardTitle>Assertions</CardTitle>
            <CardDescription>
              Optional semantic rules using JSON Pointer paths and typed expected values.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AssertionEditor control={control} errors={errors} setValue={setValue} />
          </CardContent>
        </Card>

        {/* Sticky-feeling action footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-border-subtle bg-sidebar px-5 py-4">
          <p className="flex items-center gap-2 text-[12.5px] text-text-faint">
            <Info className="h-4 w-4 shrink-0 text-text-faint" aria-hidden="true" />
            <span>Configuration is read-only after creation until update endpoints are added.</span>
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
