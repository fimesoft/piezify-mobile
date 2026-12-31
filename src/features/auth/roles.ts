import type { UserRole } from './api';

/** Mismas reglas que `@Roles` en la API: facturar, editar productos, usuarios y configuración. */
export const canManage = (role: UserRole | undefined) => role === 'GOD' || role === 'MODERATOR';
export const isGod = (role: UserRole | undefined) => role === 'GOD';
