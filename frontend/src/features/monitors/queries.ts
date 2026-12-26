import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import {
  archiveMonitor,
  createMonitor,
  fetchHealthLive,
  fetchHealthReady,
  getMonitorById,
  listMonitors,
} from '@/lib/api/endpoints';
import { isApiError } from '@/lib/api/errors';
import type { CreateMonitorPayload, MonitorDetail } from '@/lib/api/types';

export const monitorKeys = {
  all: ['monitors'] as const,
  list: () => [...monitorKeys.all, 'list'] as const,
  detail: (id: string) => [...monitorKeys.all, 'detail', id] as const,
};

export const healthKeys = {
  live: ['health', 'live'] as const,
  ready: ['health', 'ready'] as const,
};

function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (isApiError(error)) {
    // Do not retry client errors (4xx) or explicit auth failures.
    if (error.status >= 400 && error.status < 500) {
      return false;
    }
  }
  return failureCount < 1;
}

export function useMonitorsQuery() {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.list(),
    queryFn: ({ signal }) => {
      if (!token) {
        throw new Error('Authentication required.');
      }
      return listMonitors(token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token),
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

export function useMonitorDetailQuery(id: string | undefined) {
  const { token, status } = useAuth();
  return useQuery({
    queryKey: monitorKeys.detail(id ?? ''),
    queryFn: ({ signal }) => {
      if (!token || !id) {
        throw new Error('Monitor ID and authentication are required.');
      }
      return getMonitorById(id, token, signal);
    },
    enabled: status === 'authenticated' && Boolean(token) && Boolean(id),
    staleTime: 30_000,
    retry: shouldRetryRequest,
  });
}

export function useCreateMonitorMutation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateMonitorPayload) => {
      if (!token) {
        throw new Error('Authentication required.');
      }
      return createMonitor(payload, token);
    },
    onSuccess: (created: MonitorDetail) => {
      queryClient.setQueryData(monitorKeys.detail(created._id), created);
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
    },
  });
}

export function useArchiveMonitorMutation() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => {
      if (!token) {
        throw new Error('Authentication required.');
      }
      return archiveMonitor(id, token);
    },
    onSuccess: (_data, id) => {
      void queryClient.invalidateQueries({ queryKey: monitorKeys.list() });
      void queryClient.invalidateQueries({ queryKey: monitorKeys.detail(id) });
    },
  });
}

export function useHealthLiveQuery() {
  return useQuery({
    queryKey: healthKeys.live,
    queryFn: ({ signal }) => fetchHealthLive(signal),
    staleTime: 30_000,
    retry: false,
  });
}

export function useHealthReadyQuery() {
  return useQuery({
    queryKey: healthKeys.ready,
    queryFn: ({ signal }) => fetchHealthReady(signal),
    staleTime: 30_000,
    retry: false,
  });
}
