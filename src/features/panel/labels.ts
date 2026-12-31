import { ApiError } from '@/shared/api/errors';
import { describeError } from '@/shared/ui';
import { formatPrice } from '@/features/storefront/format';
import { type OrderStatus, type Product, toAmount } from './api';

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  fulfilled: 'Facturado',
  cancelled: 'Cancelado',
};

export const buyerName = (o: { buyerName: string | null; buyerLastname: string | null }) =>
  [o.buyerName, o.buyerLastname].filter(Boolean).join(' ');

const dateTime = new Intl.DateTimeFormat('es-AR', { dateStyle: 'short', timeStyle: 'short' });
export const formatDateTime = (iso: string) => dateTime.format(new Date(iso));

export function orderErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'ORDER_CANCEL_REQUIRES_MODERATOR') return 'El pedido ya tiene factura: solo un encargado puede cancelarlo.';
    if (error.code === 'ORDER_STOCK_CONFLICT') return 'El pago se acreditó pero no había stock. Resolvelo con el comprador.';
    if (error.code === 'ORDER_NOT_CANCELLABLE') return 'Este pedido todavía no se pagó: se libera solo al vencer.';
    if (error.status === 400 || error.status === 409) return 'El pedido cambió de estado. Actualizá y volvé a intentar.';
  }
  return describeError(error).message;
}

export function productPrice(p: Product, currency: string | null | undefined) {
  const min = toAmount(p.minPrice ?? p.price);
  const max = toAmount(p.maxPrice ?? p.price);
  return `${max > min ? 'Desde ' : ''}${formatPrice(min, currency)}`;
}
