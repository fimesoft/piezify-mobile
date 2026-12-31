import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config';
import { ApiError, errorFromBody } from './errors';

type Query = Record<string, string | number | boolean | undefined | null | readonly number[]>;

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  query?: Query;
  body?: unknown;
  headers?: Record<string, string>;
  /** Señal de TanStack Query o del llamador; se combina con el timeout. */
  signal?: AbortSignal;
  timeoutMs?: number;
}

type TokenProvider = () => string | null;
type UnauthorizedHandler = () => void;

let getToken: TokenProvider = () => null;
let onUnauthorized: UnauthorizedHandler = () => {};

/** La sesión registra cómo obtener el token y qué hacer ante un 401. */
export function configureApiSession(provider: TokenProvider, unauthorized: UnauthorizedHandler) {
  getToken = provider;
  onUnauthorized = unauthorized;
}

function buildUrl(path: string, query?: Query) {
  const url = `${API_BASE_URL}${path}`;
  if (!query) return url;
  const params: string[] = [];
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    const str = Array.isArray(value) ? value.join(',') : String(value);
    params.push(`${encodeURIComponent(key)}=${encodeURIComponent(str)}`);
  }
  return params.length ? `${url}?${params.join('&')}` : url;
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', query, body, signal, timeoutMs = REQUEST_TIMEOUT_MS } = options;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort();
  signal?.addEventListener('abort', abortFromCaller);

  const headers: Record<string, string> = { Accept: 'application/json', 'X-Client': 'piezify-ios', ...options.headers };
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      // La API actual autentica con la cookie httpOnly `token`; ver docs/api-contracts.md.
      credentials: 'include',
      signal: controller.signal,
    });
  } catch {
    if (timedOut) throw new ApiError('timeout', 0, null);
    if (signal?.aborted) throw new ApiError('aborted', 0, null);
    throw new ApiError('network', 0, null);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abortFromCaller);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const error = errorFromBody(res.status, data);
    if (error.isUnauthorized) onUnauthorized();
    throw error;
  }
  return data as T;
}
