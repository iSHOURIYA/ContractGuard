import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { ToastProvider } from '@/components/ui/Toast';
import { AccountPage } from '@/features/auth/AccountPage';
import { AuthPage } from '@/features/auth/AuthPage';
import { AuthProvider } from '@/features/auth/AuthContext';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { CreateMonitorPage } from '@/features/monitors/CreateMonitorPage';
import { MonitorDetailPage } from '@/features/monitors/MonitorDetailPage';
import { MonitorsPage } from '@/features/monitors/MonitorsPage';
import { LandingPage } from '@/features/landing/LandingPage';
import { OverviewPage } from '@/features/overview/OverviewPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: false,
    },
    mutations: {
      retry: false,
    },
  },
});

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<AuthPage initialMode="login" />} />
                <Route path="/register" element={<AuthPage initialMode="register" />} />

                <Route element={<ProtectedRoute />}>
                  <Route element={<AppShell />}>
                    <Route path="/dashboard" element={<OverviewPage />} />
                    <Route path="/overview" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/monitors" element={<MonitorsPage />} />
                    <Route path="/monitors/new" element={<CreateMonitorPage />} />
                    <Route path="/monitors/:id" element={<MonitorDetailPage />} />
                    <Route path="/account" element={<AccountPage />} />
                  </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
