import * as React from 'react';
import {
  AlertCircle,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Radar,
  UserCircle2,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import {
  useIncidentsQuery,
  useMonitorsQuery,
} from '@/features/monitors/queries';
import { cn } from '@/lib/cn';
import { getInitials } from '@/lib/format';

interface BreadcrumbItem {
  label: string;
  to?: string;
}

function getBreadcrumbs(pathname: string): BreadcrumbItem[] {
  if (pathname === '/dashboard' || pathname === '/overview') {
    return [{ label: 'Overview' }];
  }
  if (pathname === '/monitors') {
    return [
      { label: 'Overview', to: '/dashboard' },
      { label: 'Monitors' },
    ];
  }
  if (pathname === '/monitors/new') {
    return [
      { label: 'Monitors', to: '/monitors' },
      { label: 'New monitor' },
    ];
  }
  if (pathname.endsWith('/edit') && pathname.startsWith('/monitors/')) {
    return [
      { label: 'Monitors', to: '/monitors' },
      { label: 'Edit monitor' },
    ];
  }
  if (pathname.startsWith('/monitors/')) {
    return [
      { label: 'Monitors', to: '/monitors' },
      { label: 'Monitor detail' },
    ];
  }
  if (pathname.startsWith('/checks/')) {
    return [
      { label: 'Monitors', to: '/monitors' },
      { label: 'Check investigation' },
    ];
  }
  if (pathname === '/incidents') {
    return [
      { label: 'Overview', to: '/dashboard' },
      { label: 'Incidents' },
    ];
  }
  if (pathname.startsWith('/incidents/')) {
    return [
      { label: 'Incidents', to: '/incidents' },
      { label: 'Incident detail' },
    ];
  }
  if (pathname === '/account') {
    return [
      { label: 'Overview', to: '/dashboard' },
      { label: 'Account' },
    ];
  }
  return [{ label: 'Workspace' }];
}

function SidebarContent({
  monitorCount,
  openIncidentCount,
  onNavigate,
}: {
  monitorCount: number | undefined;
  openIncidentCount: number | undefined;
  onNavigate?: () => void;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = () => {
    logout();
    onNavigate?.();
    navigate('/login', { replace: true });
  };

  const navItems = [
    {
      label: 'Overview',
      to: '/dashboard',
      end: true,
      icon: LayoutDashboard,
    },
    {
      label: 'Monitors',
      to: '/monitors',
      end: false,
      icon: Radar,
      count: monitorCount,
    },
    {
      label: 'Incidents',
      to: '/incidents',
      end: false,
      icon: AlertCircle,
      count: openIncidentCount,
      alertTone: typeof openIncidentCount === 'number' && openIncidentCount > 0,
    },
  ];

  return (
    <div className="flex h-full flex-col bg-sidebar">
      <div className="flex h-14 items-center px-5 border-b border-border-subtle shrink-0">
        <Link
          to="/"
          title="ContractGuard home"
          onClick={onNavigate}
          className="rounded-md focus-visible:outline-2 focus-visible:outline-accent"
        >
          <Logo size="sm" />
        </Link>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  'group flex items-center justify-between rounded-md px-3 py-2 text-[13.5px] font-medium transition-colors duration-150',
                  isActive
                    ? 'bg-accent/12 text-text-primary border border-accent/25'
                    : 'text-text-muted border border-transparent hover:bg-surface hover:text-text-primary',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0',
                        isActive ? 'text-accent' : 'text-text-faint group-hover:text-text-muted',
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span
                      className={cn(
                        'ml-2 rounded px-1.5 py-0.5 font-mono text-[11px] tabular-nums border',
                        'alertTone' in item && item.alertTone
                          ? 'bg-critical/15 text-critical border-critical/35'
                          : 'bg-canvas/70 text-text-muted border-border-subtle/60',
                      )}
                    >
                      {item.count}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-border-subtle p-3 space-y-1.5 shrink-0">
        <NavLink
          to="/account"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              'flex items-center gap-2.5 rounded-md px-2.5 py-2 transition-colors',
              isActive
                ? 'bg-accent/12 text-text-primary border border-accent/25'
                : 'border border-transparent hover:bg-surface text-text-muted hover:text-text-primary',
            )
          }
        >
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-surface border border-border-subtle text-[11px] font-semibold text-text-primary"
            aria-hidden="true"
          >
            {getInitials(user?.name)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-text-primary leading-tight">
              {user?.name ?? 'Account'}
            </span>
            <span className="block truncate text-[11.5px] text-text-faint leading-tight mt-0.5">
              {user?.email ?? ''}
            </span>
          </span>
          <UserCircle2 className="h-4 w-4 shrink-0 text-text-faint" aria-hidden="true" />
        </NavLink>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-[13px] font-medium text-text-muted hover:text-critical hover:bg-critical/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );
}

export function AppShell() {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const { data: monitors } = useMonitorsQuery();
  const { data: incidents } = useIncidentsQuery();
  const openIncidentCount = incidents
    ? incidents.filter((inc) => inc.status.toUpperCase() === 'OPEN').length
    : undefined;
  const breadcrumbs = getBreadcrumbs(location.pathname);
  const showCreateButton = location.pathname !== '/monitors/new';

  React.useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  React.useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen bg-canvas flex">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-md focus:bg-accent focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-[#0E1016]"
      >
        Skip to main content
      </a>

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 border-r border-border-subtle z-30">
        <SidebarContent
          monitorCount={monitors?.length}
          openIncidentCount={openIncidentCount}
        />
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/65 cg-fade-in"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-64 max-w-[82vw] border-r border-border-subtle shadow-2xl cg-drawer-in">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="absolute right-3 top-3 z-10 rounded-md p-1.5 text-text-muted hover:text-text-primary hover:bg-surface"
              aria-label="Close navigation menu"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              monitorCount={monitors?.length}
              openIncidentCount={openIncidentCount}
              onNavigate={() => setMobileMenuOpen(false)}
            />
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-border-subtle bg-canvas/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden -ml-1.5"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </Button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              {breadcrumbs.map((crumb, idx) => (
                <React.Fragment key={`${crumb.label}-${idx}`}>
                  {idx > 0 && (
                    <ChevronRight className="h-3.5 w-3.5 text-text-faint shrink-0" aria-hidden="true" />
                  )}
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="text-text-muted hover:text-text-primary transition-colors truncate"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="font-medium text-text-primary truncate">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {showCreateButton && (
              <Button asChild variant="primary" size="sm">
                <Link to="/monitors/new">
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Create monitor</span>
                  <span className="sm:hidden">New</span>
                </Link>
              </Button>
            )}
          </div>
        </header>

        <main
          id="main-content"
          className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7"
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
