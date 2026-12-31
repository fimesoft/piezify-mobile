import type { SessionUser, UserRole } from './api';

/** Mismas reglas que `@Roles` en la API: facturar, editar productos, usuarios y configuración. */
export const canManage = (role: UserRole | undefined) => role === 'GOD' || role === 'MODERATOR';
export const isGod = (role: UserRole | undefined) => role === 'GOD';
/** Facturar y ver pedidos u operaciones exige un comercio: GOD no tiene uno propio y la API responde `TENANT_REQUIRED`. */
export const canSell = (user: SessionUser | null | undefined) => canManage(user?.role) && !!user?.tenantId;
