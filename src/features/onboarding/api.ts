import { request } from '@/shared/api/client';
import type { LoginResponse } from '@/features/auth/api';

export interface OnboardingCountry {
  code: string;
  name: string;
  phoneCode: string | null;
}

/** Contrato de `CreateOnboardingDto`. La contraseña y el código nunca se persisten. */
export interface CreateOnboardingPayload {
  email: string;
  emailProof: string;
  password: string;
  country: string;
  name: string;
  storeName: string;
  storeTypeIds: number[];
  address?: string;
  phone?: string;
}

export interface StoreType {
  id: number;
  name: string;
  normalizedName: string;
  icon: string;
}

export const onboardingApi = {
  storeTypes: (signal?: AbortSignal) => request<StoreType[]>('/store-types', { signal }),
  countries: (signal?: AbortSignal) => request<OnboardingCountry[]>('/onboarding/countries', { signal }),
  checkStoreName: (name: string, signal?: AbortSignal) =>
    request<{ available: true }>('/onboarding/store-name', { query: { name }, signal }),
  sendCode: (email: string) => request<{ message: string }>('/onboarding/email/send-code', { method: 'POST', body: { email } }),
  verifyCode: (email: string, code: string) =>
    request<{ emailProof: string }>('/onboarding/email/verify', { method: 'POST', body: { email, code } }),
  create: (payload: CreateOnboardingPayload) => request<LoginResponse>('/onboarding', { method: 'POST', body: payload }),
};
