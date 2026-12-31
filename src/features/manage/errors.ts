import { ApiError } from '@/shared/api/errors';
import { describeError } from '@/shared/ui';

const MESSAGES: Record<string, string> = {
  OUT_OF_STOCK: 'No hay stock suficiente para uno de los productos.',
  STOCK_BELOW_RESERVED: 'El stock no puede quedar por debajo de lo reservado en compras en curso.',
  BRAND_HAS_REPLACEMENTS: 'La marca tiene productos asociados: no se puede eliminar.',
  PRODUCT_TYPE_HAS_PRODUCTS: 'El tipo tiene productos asociados: no se puede eliminar.',
  REPLACEMENT_COST_EXCEEDS_PRICE: 'El costo no puede superar el precio.',
  REPLACEMENT_SKU_EXISTS: 'Ya tenés un producto con ese SKU.',
  VARIANT_SKU_ALREADY_EXISTS: 'Ya tenés una variante con ese SKU.',
};

/** Traduce los códigos de la API que estas pantallas pueden recibir; el resto usa el mensaje genérico. */
export function manageErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code && MESSAGES[error.code]) return MESSAGES[error.code] ?? '';
    if (error.status === 403) return 'Tu usuario no tiene permiso para esta acción.';
    if (error.status === 409) return error.messages[0] ?? 'Hay un conflicto con los datos actuales. Actualizá y probá de nuevo.';
    if (error.status === 400 && error.messages.length) return error.messages.join('\n');
  }
  return describeError(error).message;
}
