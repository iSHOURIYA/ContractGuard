import type { UseFormReturn } from 'react-hook-form';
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
import { AssertionEditor } from './AssertionEditor';
import type { CreateMonitorFormValues } from './schemas';

interface MonitorFormFieldsProps {
  form: UseFormReturn<CreateMonitorFormValues>;
}

/** Shared Endpoint, Monitoring Policy, and Assertions sections for Create & Edit Monitor. */
export function MonitorFormFields({ form }: MonitorFormFieldsProps) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = form;

  return (
    <>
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
                <p className="text-[12px] text-text-faint">Include http:// or https://.</p>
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
            Timing, HTTP status, latency, and state-transition thresholds for checks.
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
    </>
  );
}
