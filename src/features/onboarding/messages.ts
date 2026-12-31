import { ApiError } from '@/shared/api/errors';
import { describeError } from '@/shared/ui';

/** Textos de los códigos de `src/common/error-codes.ts` que puede devolver el alta. */
const MESSAGES: Record<string, string> = {
  EMAIL_ALREADY_REGISTERED: 'Ya existe una cuenta con ese correo.',
  EMAIL_INVALID: 'Ingresá un correo electrónico válido.',
  PASSWORD_TOO_SHORT: 'La contraseña debe tener al menos 6 caracteres.',
  PASSWORD_TOO_LONG: 'La contraseña no puede superar los 72 caracteres.',
  PASSWORD_NO_UPPERCASE: 'La contraseña debe incluir al menos una letra mayúscula.',
  PASSWORD_NO_NUMBER: 'La contraseña debe incluir al menos un número.',
  EMAIL_NOT_VERIFIED_FOR_ONBOARDING: 'Tu verificación de correo venció. Volvé a verificar tu correo para continuar.',
  VERIFICATION_CODE_INVALID: 'El código es incorrecto.',
  VERIFICATION_CODE_EXPIRED: 'El código venció. Pedí uno nuevo.',
  VERIFICATION_TOO_MANY_ATTEMPTS: 'Demasiados intentos. Pedí un código nuevo.',
  VERIFICATION_RESEND_TOO_SOON: 'Esperá un momento antes de pedir otro código.',
  VERIFICATION_EMAIL_FAILED: 'No pudimos enviar el correo de verificación. Probá de nuevo más tarde.',
  TENANT_NAME_TAKEN: 'Ya existe una tienda con ese nombre.',
  TENANT_NAME_TOO_SHORT: 'El nombre de la tienda debe tener al menos 3 letras o números.',
  TENANT_NAME_RESERVED: 'Ese nombre de tienda no está disponible.',
};

export function onboardingErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    for (const code of [error.code, ...error.messages]) {
      const message = code ? MESSAGES[code] : undefined;
      if (message) return message;
    }
    if (error.status === 429) return 'Demasiados intentos. Esperá un momento y volvé a probar.';
  }
  return describeError(error).message;
}
