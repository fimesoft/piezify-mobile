export type ApiErrorKind = 'http' | 'network' | 'timeout' | 'aborted';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;
  /** Código de `src/common/error-codes.ts` de repuestito-api, si la API lo envió. */
  readonly code: string | null;
  readonly messages: string[];

  constructor(kind: ApiErrorKind, status: number, code: string | null, messages: string[] = []) {
    super(code ?? (messages[0] || kind));
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.code = code;
    this.messages = messages;
  }

  get isUnauthorized() {
    return this.status === 401;
  }

  get isForbidden() {
    return this.status === 403;
  }

  get isOffline() {
    return this.kind === 'network';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Normaliza `{ statusCode, code }` y los errores de validación `{ statusCode, message: string[] }`. */
export function errorFromBody(status: number, body: unknown): ApiError {
  if (!isRecord(body)) return new ApiError('http', status, null);
  const code = typeof body.code === 'string' ? body.code : null;
  const raw = body.message;
  const messages = Array.isArray(raw)
    ? raw.filter((m): m is string => typeof m === 'string')
    : typeof raw === 'string'
      ? [raw]
      : [];
  return new ApiError('http', status, code ?? messages[0] ?? null, messages);
}
