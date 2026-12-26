import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/Label';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { cn } from '@/lib/cn';
import { useAuth } from './AuthContext';
import {
  loginSchema,
  registerSchema,
  type LoginFormValues,
  type RegisterFormValues,
} from './schemas';

interface AuthPageProps {
  initialMode: 'login' | 'register';
}

function getSafeRedirectTarget(state: unknown): string {
  if (state && typeof state === 'object' && 'from' in state) {
    const candidate = (state as { from?: unknown }).from;
    if (
      typeof candidate === 'string' &&
      candidate.startsWith('/') &&
      !candidate.startsWith('//') &&
      candidate !== '/login' &&
      candidate !== '/register'
    ) {
      return candidate;
    }
  }
  return '/dashboard';
}

export function AuthPage({ initialMode }: AuthPageProps) {
  const { status, sessionNotice, clearSessionNotice, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = getSafeRedirectTarget(location.state);

  const [mode, setMode] = React.useState<'login' | 'register'>(initialMode);
  const [showPassword, setShowPassword] = React.useState(false);
  const [serverError, setServerError] = React.useState<{
    message: string;
    details: string[];
    requestId?: string;
  } | null>(null);

  React.useEffect(() => {
    setMode(initialMode);
    setServerError(null);
  }, [initialMode]);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
  });

  const registerForm = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
    mode: 'onSubmit',
  });

  if (status === 'authenticated') {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (next: 'login' | 'register') => {
    if (next === mode) return;
    setServerError(null);
    clearSessionNotice();
    setShowPassword(false);
    // Preserve email when switching between sign in and registration.
    const currentEmail =
      mode === 'login' ? loginForm.getValues('email') : registerForm.getValues('email');
    if (currentEmail) {
      if (next === 'login') loginForm.setValue('email', currentEmail);
      else registerForm.setValue('email', currentEmail);
    }
    navigate(next === 'login' ? '/login' : '/register', {
      replace: true,
      state: location.state,
    });
  };

  const onLoginSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    clearSessionNotice();
    try {
      await login({
        email: values.email.trim(),
        password: values.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const details = isApiError(err) ? formatValidationDetails(err.details) : [];
      const requestId = isApiError(err) ? err.requestId : undefined;
      setServerError({
        message: getUserFriendlyErrorMessage(err, 'Unable to sign in. Please try again.'),
        details,
        requestId,
      });
    }
  };

  const onRegisterSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    clearSessionNotice();
    try {
      await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const details = isApiError(err) ? formatValidationDetails(err.details) : [];
      const requestId = isApiError(err) ? err.requestId : undefined;
      setServerError({
        message: getUserFriendlyErrorMessage(err, 'Unable to create account. Please try again.'),
        details,
        requestId,
      });
    }
  };

  const isSubmitting =
    mode === 'login' ? loginForm.formState.isSubmitting : registerForm.formState.isSubmitting;

  return (
    <div className="min-h-screen bg-canvas grid lg:grid-cols-[1.08fr_1fr]">
      {/* Left technical product overview panel (desktop) */}
      <aside className="hidden lg:flex flex-col justify-between border-r border-border-subtle bg-sidebar px-10 xl:px-14 py-10">
        <div>
          <Link to="/" className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-accent">
            <Logo size="md" />
          </Link>
        </div>

        <div className="max-w-lg space-y-8">
          <div className="space-y-3">
            <h1 className="text-[28px] font-semibold tracking-[-0.025em] text-text-primary leading-[1.2]">
              Know when your API is wrong, even when it returns HTTP 200.
            </h1>
            <p className="text-[14.5px] text-text-muted leading-relaxed">
              ContractGuard lets engineering teams define endpoint monitoring policies and JSON Pointer response assertions in a structured workspace.
            </p>
          </div>

          {/* Static illustrative product concept (explicitly labeled as an example, not live data) */}
          <div className="rounded-lg border border-border-subtle bg-canvas overflow-hidden">
            <div className="flex items-center justify-between border-b border-border-subtle px-4 py-2.5 bg-surface/60">
              <span className="text-[12px] font-medium text-text-muted">
                Illustrative response schema concept
              </span>
              <span className="text-[11px] font-mono text-text-faint">
                Example payload
              </span>
            </div>
            <div className="grid grid-cols-2 divide-x divide-border-subtle font-mono text-[12px] leading-relaxed">
              <div className="p-4 space-y-1">
                <p className="text-[11px] font-sans font-medium text-success mb-2">
                  Expected shape
                </p>
                <p className="text-text-muted">{'{'}</p>
                <p className="pl-3 text-text-muted">{'"user": {'}</p>
                <p className="pl-6 text-text-primary">
                  &quot;id&quot;: <span className="text-success">123</span>,
                </p>
                <p className="pl-6 text-text-primary">
                  &quot;name&quot;: <span className="text-success">&quot;Alice&quot;</span>,
                </p>
                <p className="pl-6 text-text-primary">
                  &quot;balance&quot;: <span className="text-success">500</span>
                </p>
                <p className="pl-3 text-text-muted">{'}'}</p>
                <p className="text-text-muted">{'}'}</p>
              </div>
              <div className="p-4 space-y-1">
                <p className="text-[11px] font-sans font-medium text-critical mb-2">
                  Breaking change (HTTP 200)
                </p>
                <p className="text-text-muted">{'{'}</p>
                <p className="pl-3 text-text-muted">{'"user": {'}</p>
                <p className="pl-6 text-critical bg-critical/10 rounded px-1 -mx-1">
                  &quot;id&quot;: &quot;123&quot;,
                </p>
                <p className="pl-6 text-warning bg-warning/10 rounded px-1 -mx-1">
                  &quot;fullName&quot;: &quot;Alice&quot;
                </p>
                <p className="pl-6 text-text-faint line-through">
                  &quot;balance&quot; missing
                </p>
                <p className="pl-3 text-text-muted">{'}'}</p>
                <p className="text-text-muted">{'}'}</p>
              </div>
            </div>
            <div className="border-t border-border-subtle px-4 py-2.5 bg-surface/40 text-[12px] text-text-faint">
              Automated check execution and contract diffing are planned backend capabilities. Today, configure and manage draft monitors.
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12.5px] text-text-faint">
          <ShieldCheck className="h-4 w-4 text-accent shrink-0" aria-hidden="true" />
          <span>Bearer token authentication · Sessions expire after 1 hour</span>
        </div>
      </aside>

      {/* Right auth form panel */}
      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[400px] space-y-6">
          <div className="flex lg:hidden justify-center pb-1">
            <Link to="/" className="inline-flex rounded-md focus-visible:outline-2 focus-visible:outline-accent">
              <Logo size="md" />
            </Link>
          </div>

          <div className="space-y-1.5">
            <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-text-primary">
              {mode === 'login' ? 'Sign in to ContractGuard' : 'Create your account'}
            </h2>
            <p className="text-[13.5px] text-text-muted">
              {mode === 'login'
                ? 'Access your monitor configurations and inventory.'
                : 'Start configuring API monitors and assertion rules.'}
            </p>
          </div>

          {/* Mode toggle tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 rounded-lg border border-border-subtle bg-sidebar p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => switchMode('login')}
              className={cn(
                'h-8 rounded-md text-[13px] font-medium transition-colors cursor-pointer',
                mode === 'login'
                  ? 'bg-surface text-text-primary border border-border-subtle shadow-sm'
                  : 'text-text-muted hover:text-text-primary border border-transparent',
              )}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => switchMode('register')}
              className={cn(
                'h-8 rounded-md text-[13px] font-medium transition-colors cursor-pointer',
                mode === 'register'
                  ? 'bg-surface text-text-primary border border-border-subtle shadow-sm'
                  : 'text-text-muted hover:text-text-primary border border-transparent',
              )}
            >
              Register
            </button>
          </div>

          {sessionNotice && !serverError && (
            <Alert tone="warning" title="Session ended">
              {sessionNotice}
            </Alert>
          )}

          {serverError && (
            <Alert tone="critical" requestId={serverError.requestId}>
              <p className="text-text-primary font-medium">{serverError.message}</p>
              {serverError.details.length > 0 && (
                <ul className="mt-1.5 list-disc pl-4 space-y-0.5 text-[12.5px] text-text-muted">
                  {serverError.details.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
            </Alert>
          )}

          <div className="rounded-lg border border-border-subtle bg-surface p-6">
            {mode === 'login' ? (
              <form
                onSubmit={loginForm.handleSubmit(onLoginSubmit)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" required>
                    Email
                  </Label>
                  <Input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@company.com"
                    hasError={Boolean(loginForm.formState.errors.email)}
                    {...loginForm.register('email')}
                  />
                  {loginForm.formState.errors.email && (
                    <p className="text-[12px] text-critical">
                      {loginForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="login-password" required>
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="pr-10"
                      hasError={Boolean(loginForm.formState.errors.password)}
                      {...loginForm.register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-text-primary cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {loginForm.formState.errors.password && (
                    <p className="text-[12px] text-critical">
                      {loginForm.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full mt-2"
                >
                  {isSubmitting ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            ) : (
              <form
                onSubmit={registerForm.handleSubmit(onRegisterSubmit)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="register-name" required>
                    Full name
                  </Label>
                  <Input
                    id="register-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Alex Morgan"
                    hasError={Boolean(registerForm.formState.errors.name)}
                    {...registerForm.register('name')}
                  />
                  {registerForm.formState.errors.name && (
                    <p className="text-[12px] text-critical">
                      {registerForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-email" required>
                    Email
                  </Label>
                  <Input
                    id="register-email"
                    type="email"
                    autoComplete="email"
                    placeholder="alex@company.com"
                    hasError={Boolean(registerForm.formState.errors.email)}
                    {...registerForm.register('email')}
                  />
                  {registerForm.formState.errors.email && (
                    <p className="text-[12px] text-critical">
                      {registerForm.formState.errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-password" required>
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="register-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="8–72 characters"
                      className="pr-10"
                      hasError={Boolean(registerForm.formState.errors.password)}
                      {...registerForm.register('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-text-muted hover:text-text-primary cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {registerForm.formState.errors.password ? (
                    <p className="text-[12px] text-critical">
                      {registerForm.formState.errors.password.message}
                    </p>
                  ) : (
                    <p className="text-[12px] text-text-faint">
                      Use 8 to 72 characters.
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  loading={isSubmitting}
                  className="w-full mt-2"
                >
                  {isSubmitting ? 'Creating account…' : 'Create account'}
                </Button>
              </form>
            )}
          </div>

          <p className="text-center text-[13px] text-text-muted">
            {mode === 'login' ? (
              <>
                New to ContractGuard?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-medium text-accent hover:text-accent-hover underline underline-offset-4 cursor-pointer"
                >
                  Create an account
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-medium text-accent hover:text-accent-hover underline underline-offset-4 cursor-pointer"
                >
                  Sign in
                </button>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
}
