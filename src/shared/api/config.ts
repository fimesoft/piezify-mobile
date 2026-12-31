const apiUrl = process.env.EXPO_PUBLIC_API_URL;

if (!apiUrl) {
  throw new Error('Falta EXPO_PUBLIC_API_URL. Copiá .env.example a .env y completala.');
}

export const API_BASE_URL = `${apiUrl.replace(/\/+$/, '')}/api`;
export const STOREFRONT_DOMAIN = process.env.EXPO_PUBLIC_STOREFRONT_DOMAIN ?? 'piezify.com';
export const REQUEST_TIMEOUT_MS = 15_000;
