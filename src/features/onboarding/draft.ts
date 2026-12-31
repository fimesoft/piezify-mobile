import { localStorage } from '@/shared/storage/local';

const KEY = 'piezify.onboarding.draft';
export const TOTAL_STEPS = 8;

/** Sin contraseña, código ni prueba de correo: esos viven solo en memoria. */
export interface OnboardingDraft {
  step: number;
  country: string;
  name: string;
  storeName: string;
  storeTypeIds: number[];
  email: string;
  address: string;
  /** Dígitos sin el prefijo del país. */
  phone: string;
}

export const EMPTY_DRAFT: OnboardingDraft = {
  step: 0,
  country: '',
  name: '',
  storeName: '',
  storeTypeIds: [],
  email: '',
  address: '',
  phone: '',
};

const text = (value: unknown) => (typeof value === 'string' ? value : '');

function parseDraft(value: unknown): OnboardingDraft | null {
  if (typeof value !== 'object' || value === null) return null;
  const d = value as Record<string, unknown>;
  const step = typeof d.step === 'number' && Number.isInteger(d.step) && d.step >= 0 && d.step <= TOTAL_STEPS ? d.step : 0;
  const storeTypeIds = Array.isArray(d.storeTypeIds)
    ? d.storeTypeIds.filter((id): id is number => Number.isInteger(id)).slice(0, 3)
    : [];
  return {
    // Al reabrir ya no hay contraseña ni prueba de correo: se retoma desde la contraseña.
    step: Math.min(step, 6),
    country: text(d.country),
    name: text(d.name),
    storeName: text(d.storeName),
    storeTypeIds,
    email: text(d.email),
    address: text(d.address),
    phone: text(d.phone),
  };
}

export const onboardingDraft = {
  load: (): OnboardingDraft => localStorage.getJson(KEY, parseDraft) ?? EMPTY_DRAFT,
  save: (draft: OnboardingDraft) => localStorage.setJson(KEY, draft),
  clear: () => localStorage.remove(KEY),
};
