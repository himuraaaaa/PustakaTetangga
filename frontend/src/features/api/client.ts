export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export interface AuthResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: 'member' | 'admin';
    city: string;
    reputation_score: number;
    created_at: string;
  };
  access_token: string;
  token_type: string;
  expires_in: number;
}

const TOKEN_KEY = 'pustakatetangga_access_token';
const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
export const isBackendMode = Boolean(configuredBaseUrl);
export const apiBaseUrl = configuredBaseUrl?.replace(/\/+$/, '') ?? '';

export function getAccessToken(): string | null {
  return typeof window === 'undefined' ? null : sessionStorage.getItem(TOKEN_KEY);
}

export function setAccessToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    authenticated?: boolean;
  } = {},
): Promise<T> {
  const headers = new Headers();
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.authenticated !== false) {
    const token = getAccessToken();
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  if (response.status === 204) return undefined as T;

  const payload = await response.json().catch(() => null) as
    | { data?: T; error?: { code?: string; message?: string } }
    | null;
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message ?? `Permintaan gagal (${response.status}).`,
      response.status,
      payload?.error?.code,
    );
  }
  if (!payload || !('data' in payload)) {
    throw new ApiError('Format respons API tidak valid.', response.status);
  }
  return payload.data as T;
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Terjadi kesalahan saat menghubungi server.';
}
