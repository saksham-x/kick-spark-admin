import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import type { ApiErrorBody, AuthPayload } from '@/types';

const baseURL = import.meta.env.VITE_API_BASE_URL;
if (!baseURL) {
  // Fail loudly in development; the build would otherwise silently call the wrong host.
  console.error('VITE_API_BASE_URL is not set. Copy .env.example to .env.');
}

/**
 * The access token lives only in memory (never localStorage/sessionStorage).
 * After a reload the session is restored via the HttpOnly refresh cookie.
 */
let accessToken: string | null = null;
let sessionExpiredHandler: (() => void) | null = null;

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token;
  },
};

export function onSessionExpired(handler: (() => void) | null) {
  sessionExpiredHandler = handler;
}

export const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 30_000,
  // Required by the API's CSRF check on cookie-authenticated endpoints.
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
});

api.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

let refreshPromise: Promise<AuthPayload> | null = null;

async function performRefresh(attempt = 0): Promise<AuthPayload> {
  try {
    const { data } = await api.post<{ data: AuthPayload }>('/auth/refresh');
    tokenStore.set(data.data.accessToken);
    return data.data;
  } catch (err) {
    // Another tab rotated the refresh token a moment ago; the browser now holds the new cookie.
    if (attempt === 0 && err instanceof AxiosError && err.response?.data?.code === 'REFRESH_RACE') {
      await new Promise((r) => setTimeout(r, 400));
      return performRefresh(1);
    }
    throw err;
  }
}

/** Single-flight refresh: concurrent 401s share one refresh request. */
export function refreshSession(): Promise<AuthPayload> {
  refreshPromise ??= performRefresh().finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

type RetriableConfig = InternalAxiosRequestConfig & { _retry?: boolean };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorBody>) => {
    const original = error.config as RetriableConfig | undefined;
    const isAuthEndpoint = original?.url?.startsWith('/auth/login') || original?.url?.startsWith('/auth/refresh');

    if (error.response?.status === 401 && original && !original._retry && !isAuthEndpoint) {
      original._retry = true;
      try {
        await refreshSession();
        return api(original);
      } catch (refreshError) {
        tokenStore.set(null);
        sessionExpiredHandler?.();
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  },
);

export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (error instanceof AxiosError) {
    if (!error.response) return 'Unable to reach the server. Check your connection.';
    return error.response.data?.message ?? fallback;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

/** Maps API validation errors onto React Hook Form fields. Returns true if any were applied. */
export function applyServerErrors<T extends FieldValues>(error: unknown, setError: UseFormSetError<T>): boolean {
  if (!(error instanceof AxiosError)) return false;
  const body = error.response?.data;
  if (Array.isArray(body?.errors) && body.errors.length > 0) {
    (body.errors as Array<{ path: string; message: string }>).forEach((e) => setError(e.path as Path<T>, { type: 'server', message: e.message }));
    return true;
  }
  if (body?.code === 'CONFLICT' && !Array.isArray(body.errors) && body.errors?.field) {
    setError(body.errors.field as Path<T>, { type: 'server', message: body.message });
    return true;
  }
  return false;
}
