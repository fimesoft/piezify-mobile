import { request } from '@/shared/api/client';

export type UserRole = 'GOD' | 'MODERATOR' | 'SELLER';

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  name: string | null;
  lastname: string | null;
  tenantId: string | null;
  branchId: string | null;
  tenantCountry?: string | null;
  tenantCurrency?: string | null;
}

/** `token` solo llega si la API implementa credenciales explícitas para mobile (docs/api-contracts.md). */
export interface LoginResponse {
  user: SessionUser;
  token?: string;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<LoginResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  me: (signal?: AbortSignal) => request<SessionUser>('/auth/info', { signal }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  forgotPassword: (email: string) => request<{ message: string }>('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (email: string, code: string, password: string) =>
    request<{ message: string }>('/auth/reset-password', { method: 'POST', body: { email, code, password } }),
};

export const ROLE_LABEL: Record<UserRole, string> = {
  GOD: 'Administrador',
  MODERATOR: 'Encargado',
  SELLER: 'Vendedor',
};
