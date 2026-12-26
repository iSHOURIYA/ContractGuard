import {
  Activity,
  Award,
  CheckCircle2,
  Clock,
  Code2,
  Database,
  ExternalLink,
  FileCode2,
  Gauge,
  Github,
  Linkedin,
  Lock,
  Mail,
  Radar,
  Server,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { CopyButton } from '@/components/ui/CopyButton';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useHealthLiveQuery,
  useHealthReadyQuery,
} from '@/features/monitors/queries';
import { isApiError } from '@/lib/api/errors';
import { ASSERTION_OPERATORS } from '@/lib/assertions';
import { cn } from '@/lib/cn';

const SAMPLE_CREATE_PAYLOAD = `{
  "name": "Payment API",
  "description": "Production payment endpoint",
  "request": {
    "url": "https://api.example.com/payments/health",
    "method": "GET"
  },
  "config": {
    "intervalSeconds": 60,
    "timeoutMs": 5000,
    "latencyThresholdMs": 1500,
    "expectedStatusCode": 200,
    "failureThreshold": 2,
    "recoveryThreshold": 2
  },
  "assertions": [
    {
      "id": "success-is-true",
      "path": "/success",
      "operator": "EQUALS",
      "expected": true
    }
  ]
}`;

const LIVE_CAPABILITIES = [
  'User registration, sign in, and 1-hour Bearer JWT authentication',
  'Create, edit (PATCH), inspect, archive, activate, pause, and resume monitors',
  'Capture DRAFT JSON schemas from live GET responses and approve contract versions',
  'Run synchronous manual checks and inspect HTTP 200 vs. contract failure evidence',
  'Deduplicated incident tracking with acknowledge workflow (OPEN / ACKNOWLEDGED / RESOLVED)',
  'Account & monitor analytics (checks, availability %, compliance %, avg & p95 latency)',
];

const ROADMAP_CAPABILITIES = [
  'Deployment simulator APIs',
  'Password reset and token refresh endpoints',
  'Server-side pagination and filtering on monitor lists',
  'Multi-method HTTP requests beyond GET',
];

const ENDPOINT_SUMMARY = [
  { method: 'POST', path: '/auth/register & /auth/login', desc: 'Account auth & 1h Bearer JWT' },
  { method: 'GET', path: '/auth/me', desc: 'Session validation & profile' },
  { method: 'GET', path: '/monitors', desc: 'List non-archived monitors' },
  { method: 'POST', path: '/monitors', desc: 'Create DRAFT monitor' },
  { method: 'PATCH', path: '/monitors/:id', desc: 'Update monitor & nested config' },
  { method: 'POST', path: '/monitors/:id/{activate,pause,resume,check}', desc: 'Monitor lifecycle & manual check' },
  { method: 'POST', path: '/monitors/:id/contracts/capture', desc: 'Capture DRAFT JSON schema' },
  { method: 'POST', path: '/contracts/:id/approve', desc: 'Approve contract & activate monitor' },
  { method: 'GET', path: '/monitors/:id/checks & /checks/:id', desc: 'Check history & violation detail' },
  { method: 'GET', path: '/incidents & /incidents/:id', desc: 'List & inspect incidents' },
  { method: 'POST', path: '/incidents/:id/acknowledge', desc: 'Acknowledge open incident' },
  { method: 'GET', path: '/analytics/overview & /monitors/:id/analytics', desc: 'Availability, compliance & latency' },
  { method: 'GET', path: '/health/live & /health/ready', desc: 'Process liveness & DB readiness' },
];

const OWNER_STACK = [
  'TypeScript',
  'React',
  'Node.js',
  'Express.js',
  'Python',
  'FastAPI',
  'PostgreSQL',
  'MySQL',
  'Redis',
  'Docker',
  'Nginx',
  'REST APIs',
  'JWT Auth',
];

const OWNER_PROJECTS = [
  {
    name: 'GenAff',
    role: 'Unified AI API Gateway (Phase 1)',
    summary:
      'BYOK gateway exposing an OpenAI-compatible interface across OpenAI, Anthropic, Gemini, Mistral, Groq, Together AI, and DeepSeek.',
    href: 'https://genaff.cloud',
    linkLabel: 'genaff.cloud',
  },
  {
    name: 'FraudNet.AI',
    role: 'Real-Time Fraud Detection Platform',
    summary:
      'XGBoost inference pipeline served via a containerized REST API with sub-200ms inference, Redis, and Next.js dashboard.',
    href: 'https://github.com/iSHOURIYA/FraudNet.AI',
    linkLabel: 'GitHub',
  },
  {
    name: 'AI Investment Research Agent',
    role: 'Full-Stack Financial Research Tool',
    summary:
      'Next.js 14 and FastAPI platform combining live financial feeds, news search, JWT authentication, and LLM-assisted analysis.',
    href: 'https://inside-iim-f.vercel.app/',
    linkLabel: 'Live app',
  },
];

function MethodPill({ method }: { method: string }) {
  const tone =
    method === 'POST'
      ? 'border-accent/30 bg-accent/12 text-[#B4B5FA]'
      : method === 'DELETE'
        ? 'border-critical/30 bg-critical/10 text-critical'
        : 'border-success/30 bg-success/10 text-success';
  return (
    <span
      className={cn(
        'inline-flex w-16 justify-center rounded border px-1.5 py-0.5 font-mono text-[11px] font-medium shrink-0',
        tone,
      )}
    >
      {method}
    </span>
  );
}

function PlatformStatusPill() {
  const live = useHealthLiveQuery();
  const ready = useHealthReadyQuery();

  if (live.isLoading || ready.isLoading) {
    return (
      <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1 text-[12px] text-text-muted">
        <Activity className="h-3.5 w-3.5 text-text-faint animate-pulse" aria-hidden="true" />
        <span>Checking ContractGuard API status…</span>
      </div>
    );
  }

  const allOk = !live.isError && !ready.isError && live.data?.status && ready.data?.status;
  if (allOk) {
    return (
      <div
        className="inline-flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-[12px] text-success"
        title="Live probe of ContractGuard backend (/health/live and /health/ready)"
      >
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>ContractGuard API alive · Database ready</span>
      </div>
    );
  }

  const authBlocked =
    (isApiError(live.error) && live.error.status === 401) ||
    (isApiError(ready.error) && ready.error.status === 401);

  return (
    <div
      className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-surface px-3 py-1 text-[12px] text-text-muted"
      title={
        authBlocked
          ? 'The backend currently returns HTTP 401 on public /health/* routes. Move health routes before auth middleware.'
          : 'Backend health check could not be completed from this browser origin.'
      }
    >
      <Server className="h-3.5 w-3.5 text-text-faint shrink-0" aria-hidden="true" />
      <span>
        {authBlocked
          ? 'Health probe requires auth on backend (HTTP 401)'
          : 'Backend health probe unavailable from this origin'}
      </span>
    </div>
  );
}

export function LandingPage() {
  const { status } = useAuth();
  const isAuthenticated = status === 'authenticated';

  return (
    <div className="min-h-screen bg-canvas text-text-primary flex flex-col">
      {/* Sticky Minimal Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas/92 backdrop-blur-sm">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="rounded-md focus-visible:outline-2 focus-visible:outline-accent">
            <Logo size="sm" />
          </Link>

          <nav
            aria-label="Landing page sections"
            className="hidden md:flex items-center gap-6 text-[13.5px] text-text-muted"
          >
            <a href="#problem" className="hover:text-text-primary transition-colors">
              Problem
            </a>
            <a href="#capabilities" className="hover:text-text-primary transition-colors">
              Capabilities
            </a>
            <a href="#api" className="hover:text-text-primary transition-colors">
              API &amp; Payload
            </a>
            <a href="#owner" className="hover:text-text-primary transition-colors">
              Owner
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {isAuthenticated ? (
              <Button asChild variant="primary" size="sm">
                <Link to="/dashboard">Open workspace</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm">
                  <Link to="/login">Sign in</Link>
                </Button>
                <Button asChild variant="primary" size="sm">
                  <Link to="/register">Get started</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border-subtle">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24 grid gap-12 lg:grid-cols-[1.08fr_1fr] lg:items-center">
            <div className="space-y-6 max-w-xl">
              <PlatformStatusPill />

              <h1 className="text-[32px] sm:text-[40px] lg:text-[44px] font-semibold tracking-[-0.03em] text-text-primary leading-[1.12]">
                Know when your API breaks, even when it returns HTTP 200.
              </h1>

              <p className="text-[15.5px] text-text-muted leading-relaxed">
                ContractGuard is an API contract integrity and monitoring platform designed and owned by{' '}
                <a
                  href="#owner"
                  className="text-text-primary underline decoration-border-strong underline-offset-4 hover:decoration-accent transition-colors"
                >
                  Shouriya Tayal
                </a>
                . Capture baseline JSON schemas, enforce typed assertions, run contract checks, track deduplicated incidents, and inspect availability and latency in one workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                {isAuthenticated ? (
                  <>
                    <Button asChild variant="primary" size="lg">
                      <Link to="/dashboard">Open workspace</Link>
                    </Button>
                    <Button asChild variant="secondary" size="lg">
                      <Link to="/monitors/new">Create monitor</Link>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button asChild variant="primary" size="lg">
                      <Link to="/register">Start configuring monitors</Link>
                    </Button>
                    <Button asChild variant="secondary" size="lg">
                      <Link to="/login">Sign in</Link>
                    </Button>
                  </>
                )}
              </div>

              <p className="text-[12.5px] text-text-faint leading-relaxed">
                Covers authentication, monitor lifecycle, contract capture &amp; approval, check history with violation evidence, deduplicated incidents, analytics, and backend readiness.
              </p>
            </div>

            {/* Static illustrative schema-diff panel (explicitly labeled as an example) */}
            <div className="rounded-lg border border-border-subtle bg-sidebar overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle bg-surface/70 px-4 py-2.5">
                <span className="text-[12px] font-medium text-text-primary">
                  Product concept: HTTP 200 vs. contract break
                </span>
                <Badge tone="warning" className="font-mono text-[10.5px]">
                  Illustrative example
                </Badge>
              </div>

              <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border-subtle font-mono text-[12px] leading-relaxed">
                <div className="p-4 sm:p-5 space-y-1 bg-canvas/55">
                  <p className="font-sans text-[11.5px] font-medium text-success mb-2.5 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Expected baseline
                  </p>
                  <p className="text-text-faint">{'{'}</p>
                  <p className="pl-3 text-text-faint">{'"user": {'}</p>
                  <p className="pl-6 text-text-primary">
                    &quot;id&quot;: <span className="text-success">123</span>,
                  </p>
                  <p className="pl-6 text-text-primary">
                    &quot;name&quot;: <span className="text-success">&quot;Alice&quot;</span>,
                  </p>
                  <p className="pl-6 text-text-primary">
                    &quot;balance&quot;: <span className="text-success">500</span>
                  </p>
                  <p className="pl-3 text-text-faint">{'}'}</p>
                  <p className="text-text-faint">{'}'}</p>
                </div>

                <div className="p-4 sm:p-5 space-y-1 bg-canvas/85">
                  <p className="font-sans text-[11.5px] font-medium text-critical mb-2.5 flex items-center gap-1.5">
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Observed drift (HTTP 200)
                  </p>
                  <p className="text-text-faint">{'{'}</p>
                  <p className="pl-3 text-text-faint">{'"user": {'}</p>
                  <p className="pl-6 text-critical bg-critical/12 rounded px-1 -mx-1">
                    &quot;id&quot;: &quot;123&quot;,
                  </p>
                  <p className="pl-6 text-warning bg-warning/12 rounded px-1 -mx-1">
                    &quot;fullName&quot;: &quot;Alice&quot;
                  </p>
                  <p className="pl-6 text-text-faint line-through">
                    &quot;balance&quot; missing
                  </p>
                  <p className="pl-3 text-text-faint">{'}'}</p>
                  <p className="text-text-faint">{'}'}</p>
                </div>
              </div>

              <div className="border-t border-border-subtle px-4 py-3 bg-surface/50 space-y-1.5 text-[12px]">
                <p className="text-text-muted">
                  Contract evaluation catches: type change at{' '}
                  <code className="font-mono text-text-primary">/user/id</code>, missing{' '}
                  <code className="font-mono text-text-primary">/user/name</code> and{' '}
                  <code className="font-mono text-text-primary">/user/balance</code>, unexpected{' '}
                  <code className="font-mono text-text-primary">/user/fullName</code>.
                </p>
                <p className="text-[11.5px] text-text-faint">
                  Static diagram illustrating a silent HTTP 200 contract failure — not live check output.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* The Problem */}
        <section id="problem" className="border-b border-border-subtle bg-sidebar/40 scroll-mt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-text-primary">
                Why standard uptime checks miss breaking API changes
              </h2>
              <p className="text-[14.5px] text-text-muted leading-relaxed">
                Simple pingers stop at status codes. Production consumers fail when payloads change shape, semantic rules break, or latency quietly degrades.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-accent/25 bg-accent/10 text-accent">
                  <FileCode2 className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h3 className="text-[15.5px] font-semibold text-text-primary">
                  Silent schema drift
                </h3>
                <p className="text-[13.5px] text-text-muted leading-relaxed">
                  An endpoint can return HTTP 200 after renaming a field or turning an integer ID into a string. ContractGuard separates HTTP availability from response structure integrity.
                </p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-warning/25 bg-warning/10 text-warning">
                  <Code2 className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h3 className="text-[15.5px] font-semibold text-text-primary">
                  Typed JSON Pointer assertions
                </h3>
                <p className="text-[13.5px] text-text-muted leading-relaxed">
                  Configure rules targeting exact paths like <code className="font-mono text-[12px] text-text-primary">/success</code> or <code className="font-mono text-[12px] text-text-primary">/users/0/email</code> while strictly preserving booleans, numbers, strings, nulls, and JSON arrays.
                </p>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-md border border-success/25 bg-success/10 text-success">
                  <Gauge className="h-4.5 w-4.5" aria-hidden="true" />
                </div>
                <h3 className="text-[15.5px] font-semibold text-text-primary">
                  Policy-driven thresholds
                </h3>
                <p className="text-[13.5px] text-text-muted leading-relaxed">
                  Every monitor defines explicit check interval, request timeout, latency budget, expected HTTP status code, and consecutive failure/recovery thresholds evaluated on every run.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Truthful Current Scope vs. Roadmap */}
        <section id="capabilities" className="border-b border-border-subtle scroll-mt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-text-primary">
                Platform capabilities &amp; current scope
              </h2>
              <p className="text-[14.5px] text-text-muted leading-relaxed">
                ContractGuard never simulates check results or fabricates metrics. New monitors start as <code className="font-mono text-[12.5px] text-warning">DRAFT</code> with <code className="font-mono text-[12.5px] text-text-primary">UNKNOWN</code> health until you capture and approve a baseline contract to activate monitoring.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-success/25 bg-surface p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-text-primary flex items-center gap-2">
                    <CheckCircle2 className="h-4.5 w-4.5 text-success shrink-0" aria-hidden="true" />
                    Available now
                  </h3>
                  <Badge tone="success">Implemented</Badge>
                </div>
                <ul className="space-y-2.5 text-[13.5px] text-text-muted">
                  {LIVE_CAPABILITIES.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-success/80 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[16px] font-semibold text-text-primary flex items-center gap-2">
                    <Clock className="h-4.5 w-4.5 text-text-faint shrink-0" aria-hidden="true" />
                    Not currently exposed
                  </h3>
                  <Badge tone="neutral">Out of scope</Badge>
                </div>
                <ul className="space-y-2.5 text-[13.5px] text-text-muted">
                  {ROADMAP_CAPABILITIES.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Radar className="h-4 w-4 text-text-faint shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* API Contract & Monitor Payload Showcase */}
        <section id="api" className="border-b border-border-subtle bg-sidebar/40 scroll-mt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-text-primary">
                Documented REST API &amp; monitor configuration schema
              </h2>
              <p className="text-[14.5px] text-text-muted leading-relaxed">
                Every view in the frontend maps strictly to the backend&apos;s documented endpoints and envelopes, with zero hidden routes or mock layers.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr] items-start">
              {/* Exact endpoints list */}
              <div className="rounded-lg border border-border-subtle bg-surface overflow-hidden">
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-5 py-3 bg-sidebar/60">
                  <span className="text-[13px] font-medium text-text-primary">
                    Exposed endpoints
                  </span>
                  <span className="font-mono text-[11.5px] text-text-faint">
                    /api/v1
                  </span>
                </div>
                <ul className="divide-y divide-border-subtle text-[13px]">
                  {ENDPOINT_SUMMARY.map((ep) => (
                    <li
                      key={`${ep.method}-${ep.path}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 px-5 py-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <MethodPill method={ep.method} />
                        <code className="font-mono text-[12.5px] text-text-primary truncate">
                          {ep.path}
                        </code>
                      </div>
                      <span className="text-[12.5px] text-text-muted sm:text-right">
                        {ep.desc}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="border-t border-border-subtle px-5 py-3 bg-canvas/40 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-text-faint">
                  <span className="inline-flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Bearer JWT auth (1h expiry)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                    MongoDB ObjectId resources
                  </span>
                </div>
              </div>

              {/* Exact POST /monitors JSON sample */}
              <div className="space-y-4">
                <div className="rounded-lg border border-border-subtle bg-canvas overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-4 py-2.5 bg-surface/70">
                    <span className="font-mono text-[12px] text-text-primary">
                      POST /api/v1/monitors
                    </span>
                    <CopyButton
                      value={SAMPLE_CREATE_PAYLOAD}
                      label="Copy JSON"
                      size="sm"
                      className="h-7 px-2.5 text-[12px]"
                    />
                  </div>
                  <pre className="p-4 overflow-x-auto font-mono text-[12px] leading-relaxed text-[#D8E0EF]">
                    <code>{SAMPLE_CREATE_PAYLOAD}</code>
                  </pre>
                </div>

                <div className="rounded-lg border border-border-subtle bg-surface p-4 space-y-2.5">
                  <p className="text-[12.5px] font-medium text-text-primary">
                    Supported assertion operators
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {ASSERTION_OPERATORS.map((op) => (
                      <code
                        key={op}
                        className="rounded border border-border-subtle bg-canvas px-2 py-0.5 font-mono text-[11px] text-text-muted"
                      >
                        {op}
                      </code>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Project Ownership — Shouriya Tayal */}
        <section id="owner" className="scroll-mt-16">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-16 sm:py-24 space-y-10">
            <div className="max-w-2xl space-y-2.5">
              <h2 className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.02em] text-text-primary">
                Ownership &amp; creator
              </h2>
              <p className="text-[14.5px] text-text-muted leading-relaxed">
                ContractGuard is conceived, architected, built, and owned by <strong className="font-medium text-text-primary">Shouriya Tayal</strong>.
              </p>
            </div>

            <div className="rounded-xl border border-border-subtle bg-surface overflow-hidden">
              <div className="grid lg:grid-cols-[1.25fr_1fr] divide-y lg:divide-y-0 lg:divide-x divide-border-subtle">
                {/* Left: Creator bio & links */}
                <div className="p-6 sm:p-8 space-y-6">
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border border-accent/30 bg-accent/12 font-mono text-[18px] font-semibold text-accent"
                      aria-hidden="true"
                    >
                      ST
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="text-[20px] font-semibold tracking-[-0.015em] text-text-primary">
                        Shouriya Tayal
                      </h3>
                      <p className="text-[13.5px] text-text-muted">
                        Creator &amp; Owner, ContractGuard
                      </p>
                      <p className="text-[12.5px] text-text-faint">
                        B.Tech Computer Science &amp; Engineering · Lovely Professional University, Punjab (Since Aug 2023)
                      </p>
                    </div>
                  </div>

                  <p className="text-[14px] text-text-muted leading-relaxed">
                    Backend and full-stack builder focused on reliable REST APIs, developer infrastructure, authentication systems, and practical AI/ML engineering. Core Team Lead at ECHO Tech Organization (LPU), where he has organized inter-university hackathons for 800+ participants and mentored teams on backend architecture and API design. Previously completed internships with Springworks (Operations Intern) and Infosys Springboard (Data Science Intern).
                  </p>

                  <div className="flex items-start gap-2.5 rounded-md border border-border-subtle bg-canvas/60 px-4 py-3 text-[13px] text-text-muted">
                    <Award className="h-4 w-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      3rd Place — Smart India Inter-University Hackathon 2023 · 300+ DSA problems solved across LeetCode, CodeChef, and GeeksforGeeks.
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <Button asChild variant="secondary" size="sm">
                      <a
                        href="https://github.com/iSHOURIYA"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Github className="h-4 w-4" aria-hidden="true" />
                        <span>github.com/iSHOURIYA</span>
                        <ExternalLink className="h-3 w-3 text-text-faint" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button asChild variant="secondary" size="sm">
                      <a
                        href="https://www.linkedin.com/in/shaurya-wizard"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Linkedin className="h-4 w-4" aria-hidden="true" />
                        <span>LinkedIn</span>
                        <ExternalLink className="h-3 w-3 text-text-faint" aria-hidden="true" />
                      </a>
                    </Button>
                    <Button asChild variant="secondary" size="sm">
                      <a href="mailto:shouriyatayal1234@gmail.com">
                        <Mail className="h-4 w-4" aria-hidden="true" />
                        <span>shouriyatayal1234@gmail.com</span>
                      </a>
                    </Button>
                  </div>
                </div>

                {/* Right: Selected work & technical stack */}
                <div className="p-6 sm:p-8 space-y-6 bg-sidebar/50">
                  <div className="space-y-3">
                    <h4 className="text-[13.5px] font-semibold text-text-primary">
                      Other projects by Shouriya Tayal
                    </h4>
                    <div className="space-y-3">
                      {OWNER_PROJECTS.map((project) => (
                        <div
                          key={project.name}
                          className="rounded-md border border-border-subtle bg-canvas/65 p-3.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13.5px] font-medium text-text-primary">
                              {project.name}
                            </span>
                            <a
                              href={project.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[12px] text-accent hover:text-accent-hover"
                            >
                              <span>{project.linkLabel}</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          </div>
                          <p className="text-[11.5px] text-text-faint">{project.role}</p>
                          <p className="text-[12.5px] text-text-muted leading-relaxed">
                            {project.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-border-subtle">
                    <h4 className="text-[13.5px] font-semibold text-text-primary">
                      Core technical stack
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {OWNER_STACK.map((skill) => (
                        <span
                          key={skill}
                          className="rounded border border-border-subtle bg-canvas px-2 py-0.5 text-[12px] text-text-muted"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="border-t border-border-subtle bg-sidebar/40">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1 max-w-xl">
              <h2 className="text-[20px] font-semibold tracking-[-0.015em] text-text-primary">
                Ready to guard your APIs against silent breaking changes?
              </h2>
              <p className="text-[13.5px] text-text-muted">
                Create an account to configure monitors, approve baseline contracts, run checks, and track incidents.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {isAuthenticated ? (
                <Button asChild variant="primary" size="lg">
                  <Link to="/dashboard">Open workspace</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="secondary" size="lg">
                    <Link to="/login">Sign in</Link>
                  </Button>
                  <Button asChild variant="primary" size="lg">
                    <Link to="/register">Create account</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer with explicit ownership */}
      <footer className="border-t border-border-subtle bg-canvas">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[12.5px] text-text-faint">
          <div className="flex flex-wrap items-center gap-3">
            <Logo size="sm" />
            <span>© 2026 Shouriya Tayal. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://github.com/iSHOURIYA"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-text-primary transition-colors"
            >
              GitHub
            </a>
            <a
              href="https://www.linkedin.com/in/shaurya-wizard"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-text-primary transition-colors"
            >
              LinkedIn
            </a>
            <a
              href="mailto:shouriyatayal1234@gmail.com"
              className="hover:text-text-primary transition-colors"
            >
              Email
            </a>
            <span className="font-mono text-[11.5px] text-text-faint">
              cg.shouriya.tech
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
