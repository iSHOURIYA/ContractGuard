import * as React from 'react';
import {
  Archive,
  ExternalLink,
  Plus,
  Radar,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  HealthBadge,
  LifecycleBadge,
  MethodBadge,
} from '@/components/status/MonitorBadges';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import type { MonitorListItem } from '@/lib/api/types';
import {
  formatValidationDetails,
  getUserFriendlyErrorMessage,
  isApiError,
} from '@/lib/api/errors';
import { formatDateTime, getDisplayHost } from '@/lib/format';
import { ArchiveMonitorDialog } from './ArchiveMonitorDialog';
import { useMonitorsQuery } from './queries';

type SortOption = 'newest' | 'oldest' | 'name-asc' | 'name-desc';

const STATE_OPTIONS = [
  { value: 'ALL', label: 'All states' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'PAUSED', label: 'Paused' },
  { value: 'ARCHIVED', label: 'Archived' },
];

const HEALTH_OPTIONS = [
  { value: 'ALL', label: 'All health' },
  { value: 'UNKNOWN', label: 'Unknown (unmeasured)' },
  { value: 'HEALTHY', label: 'Healthy' },
  { value: 'DEGRADED', label: 'Degraded' },
  { value: 'FAILING', label: 'Failing' },
];

export function MonitorsPage() {
  const { data: monitors, isLoading, isError, error, refetch, isFetching } = useMonitorsQuery();

  const [search, setSearch] = React.useState('');
  const [stateFilter, setStateFilter] = React.useState('ALL');
  const [healthFilter, setHealthFilter] = React.useState('ALL');
  const [sortBy, setSortBy] = React.useState<SortOption>('newest');
  const [archiveTarget, setArchiveTarget] = React.useState<MonitorListItem | null>(null);

  const hasTimestamps = React.useMemo(
    () => (monitors ?? []).some((m) => Boolean(m.createdAt)),
    [monitors],
  );

  const hasUrls = React.useMemo(
    () => (monitors ?? []).some((m) => Boolean(m.request?.url)),
    [monitors],
  );

  const filteredMonitors = React.useMemo(() => {
    const raw = monitors ?? [];
    const query = search.trim().toLowerCase();

    const filtered = raw.filter((monitor) => {
      if (stateFilter !== 'ALL' && monitor.state.toUpperCase() !== stateFilter) {
        return false;
      }
      if (healthFilter !== 'ALL' && monitor.health.toUpperCase() !== healthFilter) {
        return false;
      }
      if (query) {
        const matchesName = monitor.name.toLowerCase().includes(query);
        const matchesUrl = monitor.request?.url?.toLowerCase().includes(query) ?? false;
        if (!matchesName && !matchesUrl) {
          return false;
        }
      }
      return true;
    });

    const sorted = [...filtered];
    switch (sortBy) {
      case 'oldest':
        if (hasTimestamps) {
          sorted.sort((a, b) => {
            const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return ta - tb;
          });
        } else {
          sorted.reverse();
        }
        break;
      case 'name-asc':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'name-desc':
        sorted.sort((a, b) => b.name.localeCompare(a.name));
        break;
      case 'newest':
      default:
        // Backend already returns newest first; sort explicitly only when timestamps exist.
        if (hasTimestamps) {
          sorted.sort((a, b) => {
            const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
            const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
            return tb - ta;
          });
        }
        break;
    }

    return sorted;
  }, [monitors, search, stateFilter, healthFilter, sortBy, hasTimestamps]);

  const filtersActive =
    search.trim().length > 0 || stateFilter !== 'ALL' || healthFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setStateFilter('ALL');
    setHealthFilter('ALL');
    setSortBy('newest');
  };

  const errorRequestId = isApiError(error) ? error.requestId : undefined;
  const errorDetails = isApiError(error) ? formatValidationDetails(error.details) : [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitors"
        description="Your non-archived monitors ordered newest first. Search, filter, and sort apply locally over the full array returned by GET /monitors."
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void refetch()}
            loading={isFetching && !isLoading}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        }
      />

      {isError && (
        <Alert
          tone="critical"
          title="Could not load monitors"
          requestId={errorRequestId}
          actions={
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          }
        >
          <p>{getUserFriendlyErrorMessage(error)}</p>
          {errorDetails.length > 0 && (
            <ul className="mt-1 list-disc pl-4 text-[12.5px]">
              {errorDetails.map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      {/* Local Filter Toolbar */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-faint"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={hasUrls ? 'Filter by name or URL…' : 'Filter by monitor name…'}
            aria-label="Filter monitors"
            className="pl-9 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-text-faint hover:text-text-primary cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <div className="sm:w-36">
            <Select value={stateFilter} onValueChange={setStateFilter}>
              <SelectTrigger aria-label="Filter by lifecycle state">
                <SelectValue placeholder="All states" />
              </SelectTrigger>
              <SelectContent>
                {STATE_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="sm:w-44">
            <Select value={healthFilter} onValueChange={setHealthFilter}>
              <SelectTrigger aria-label="Filter by health status">
                <SelectValue placeholder="All health" />
              </SelectTrigger>
              <SelectContent>
                {HEALTH_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="col-span-2 sm:w-40">
            <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortOption)}>
              <SelectTrigger aria-label="Sort monitors">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="name-asc">Name (A–Z)</SelectItem>
                <SelectItem value="name-desc">Name (Z–A)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Results count summary */}
      {!isLoading && !isError && (monitors?.length ?? 0) > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-text-faint">
          <p className="tabular-nums">
            Showing <span className="text-text-muted font-medium">{filteredMonitors.length}</span> of{' '}
            <span className="text-text-muted font-medium">{monitors?.length ?? 0}</span> monitors
            {filtersActive ? ' (filtered locally)' : ''}
          </p>
          {filtersActive && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-accent hover:text-accent-hover underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      )}

      {/* Table / Empty / Loading states */}
      <Card className="overflow-hidden">
        {isLoading ? (
          <div className="p-5 space-y-4">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <Skeleton className="h-4 w-48" />
                  <Skeleton className="h-3 w-72 max-w-full" />
                </div>
                <Skeleton className="h-5 w-16 hidden sm:block" />
                <Skeleton className="h-5 w-20 hidden sm:block" />
                <Skeleton className="h-8 w-20" />
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="p-8 text-center space-y-3">
            <p className="text-[14px] text-text-muted">
              Unable to display monitors because the request failed.
            </p>
            <Button variant="secondary" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : (monitors?.length ?? 0) === 0 ? (
          <div className="px-6 py-14 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border border-border-subtle bg-canvas text-accent">
              <Radar className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              <h2 className="text-[16px] font-semibold text-text-primary">
                No monitors yet
              </h2>
              <p className="text-[13.5px] text-text-muted leading-relaxed">
                Create a draft monitor to save your endpoint configuration, latency thresholds, and JSON Pointer assertions.
              </p>
            </div>
            <Button asChild variant="primary">
              <Link to="/monitors/new">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create monitor</span>
              </Link>
            </Button>
          </div>
        ) : filteredMonitors.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-3">
            <p className="text-[14.5px] font-medium text-text-primary">
              No monitors match your current filters
            </p>
            <p className="text-[13px] text-text-muted">
              Try adjusting your search query, lifecycle state, or health filter.
            </p>
            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Reset filters
            </Button>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border-subtle bg-sidebar/70 text-[12px] font-medium text-text-muted">
                    <th scope="col" className="py-3 pl-5 pr-4">Monitor</th>
                    {hasUrls && <th scope="col" className="py-3 px-4">Endpoint</th>}
                    <th scope="col" className="py-3 px-4">Lifecycle</th>
                    <th scope="col" className="py-3 px-4">Health</th>
                    {hasTimestamps && <th scope="col" className="py-3 px-4">Created</th>}
                    <th scope="col" className="py-3 pl-4 pr-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle text-[13.5px]">
                  {filteredMonitors.map((monitor) => (
                    <tr
                      key={monitor._id}
                      className="hover:bg-surface-hover/55 transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-4 max-w-[260px]">
                        <Link
                          to={`/monitors/${encodeURIComponent(monitor._id)}`}
                          className="font-medium text-text-primary hover:text-accent transition-colors block truncate"
                        >
                          {monitor.name}
                        </Link>
                        {!hasUrls && (
                          <span className="text-[12px] text-text-faint">
                            Open details for endpoint &amp; rules
                          </span>
                        )}
                      </td>

                      {hasUrls && (
                        <td className="py-3.5 px-4 max-w-[300px]">
                          {monitor.request?.url ? (
                            <div className="flex items-center gap-2 min-w-0">
                              <MethodBadge method={monitor.request.method} />
                              <span
                                className="font-mono text-[12px] text-text-muted truncate"
                                title={monitor.request.url}
                              >
                                {getDisplayHost(monitor.request.url)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-[12px] text-text-faint">Available in detail</span>
                          )}
                        </td>
                      )}

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <LifecycleBadge state={monitor.state} />
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <HealthBadge health={monitor.health} compact />
                      </td>

                      {hasTimestamps && (
                        <td className="py-3.5 px-4 whitespace-nowrap text-[12.5px] text-text-muted tabular-nums">
                          {monitor.createdAt ? formatDateTime(monitor.createdAt) : '—'}
                        </td>
                      )}

                      <td className="py-3.5 pl-4 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button asChild variant="ghost" size="sm">
                            <Link to={`/monitors/${encodeURIComponent(monitor._id)}`}>
                              <span>Details</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>
                          </Button>
                          {monitor.state.toUpperCase() !== 'ARCHIVED' && (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-text-muted hover:text-critical hover:bg-critical/10"
                              onClick={() => setArchiveTarget(monitor)}
                            >
                              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Archive</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile stacked cards */}
            <ul className="md:hidden divide-y divide-border-subtle">
              {filteredMonitors.map((monitor) => (
                <li key={monitor._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <Link
                        to={`/monitors/${encodeURIComponent(monitor._id)}`}
                        className="text-[14.5px] font-medium text-text-primary hover:text-accent break-words"
                      >
                        {monitor.name}
                      </Link>
                      {monitor.request?.url && (
                        <div className="flex items-center gap-1.5 min-w-0">
                          <MethodBadge method={monitor.request.method} />
                          <span className="font-mono text-[11.5px] text-text-muted truncate">
                            {getDisplayHost(monitor.request.url)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <LifecycleBadge state={monitor.state} />
                    <HealthBadge health={monitor.health} compact />
                  </div>

                  {monitor.createdAt && (
                    <p className="text-[12px] text-text-faint tabular-nums">
                      Created {formatDateTime(monitor.createdAt)}
                    </p>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <Button asChild variant="secondary" size="sm" className="flex-1">
                      <Link to={`/monitors/${encodeURIComponent(monitor._id)}`}>
                        View details
                      </Link>
                    </Button>
                    {monitor.state.toUpperCase() !== 'ARCHIVED' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-text-muted hover:text-critical hover:bg-critical/10"
                        onClick={() => setArchiveTarget(monitor)}
                      >
                        <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Archive</span>
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <ArchiveMonitorDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(null);
        }}
        monitor={archiveTarget}
      />
    </div>
  );
}
