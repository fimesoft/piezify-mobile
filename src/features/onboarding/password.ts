/** Debe coincidir con `IsValidPassword` de repuestito-api (`src/common/password.decorator.ts`). */
export const PASSWORD_RULES: readonly { label: string; test: (password: string) => boolean }[] = [
  { label: 'Entre 6 y 72 caracteres', test: (p) => p.length >= 6 && p.length <= 72 },
  { label: 'Una letra mayúscula', test: (p) => /[A-Z]/.test(p) },
  { label: 'Un número', test: (p) => /\d/.test(p) },
];

/** Para el generador de contraseñas seguras de iOS. */
export const IOS_PASSWORD_RULES = 'minlength: 6; maxlength: 72; required: upper; required: digit;';

export function validatePassword(password: string): string | null {
  if (password.length < 6) return 'La contraseña debe tener al menos 6 caracteres.';
  if (password.length > 72) return 'La contraseña no puede superar los 72 caracteres.';
  if (!/[A-Z]/.test(password)) return 'La contraseña debe incluir al menos una letra mayúscula.';
  if (!/\d/.test(password)) return 'La contraseña debe incluir al menos un número.';
  return null;
}
