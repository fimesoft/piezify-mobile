import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { storefrontApi } from '@/features/storefront/api';
import type { CartLine } from './cart-store';

/**
 * Cotización autoritativa del servidor. La query key incluye las líneas exactas:
 * una respuesta de un carrito anterior nunca se aplica al carrito actual (TanStack
 * cancela la petición vieja vía `signal`), y `isCurrent` exige que la cotización
 * mostrada corresponda al carrito actual antes de habilitar el pedido.
 */
export function useQuote(store: string, lines: CartLine[]) {
  const query = useQuery({
    queryKey: ['storefront', store, 'quote', lines],
    queryFn: ({ signal }) => storefrontApi.quote(store, lines, signal),
    enabled: lines.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
  const isCurrent = query.isSuccess && !query.isPlaceholderData && !query.isFetching;
  const allOk = !!query.data && query.data.lines.every((l) => l.status === 'ok');
  return { ...query, isCurrent, canCheckout: isCurrent && allOk && lines.length > 0 };
}
