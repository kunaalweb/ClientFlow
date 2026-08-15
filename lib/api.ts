export interface ApiError {
  success: boolean;
  error?: string;
  message?: string;
  [key: string]: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

/**
 * Thin wrapper around fetch for the app's JSON API routes.
 * Throws an Error with the server's message on non-2xx responses.
 */
export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>)
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, { ...options, headers, cache: 'no-store' });

  let payload: ApiResponse<T> | ApiError | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T> | ApiError;
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const message =
      (payload as ApiError | null)?.error ??
      (payload as ApiError | null)?.message ??
      `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  const data = payload as ApiResponse<T>;
  if (!data.success) {
    throw new Error(data.error ?? 'Unexpected error');
  }

  return data.data as T;
}
