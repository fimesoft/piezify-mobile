import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { panelApi, type Order, type OrderStatus } from './api';

const ORDERS_PAGE = 20;
const PRODUCTS_PAGE = 20;

/** Todo lo del panel cuelga de `['panel', …]`: el cierre de sesión lo borra entero. */
export const panelKeys = {
  dashboard: ['panel', 'dashboard'] as const,
  sales: (days: number) => ['panel', 'sales', days] as const,
  orders: ['panel', 'orders'] as const,
  orderList: (status: OrderStatus | undefined) => ['panel', 'orders', 'list', status ?? 'all'] as const,
  order: (id: string) => ['panel', 'orders', 'detail', id] as const,
  products: (search: string) => ['panel', 'products', 'list', search] as const,
  product: (id: string) => ['panel', 'products', 'detail', id] as const,
};

export function useDashboard() {
  return useQuery({ queryKey: panelKeys.dashboard, queryFn: ({ signal }) => panelApi.dashboard(signal) });
}

export function useSales(days: number) {
  return useQuery({ queryKey: panelKeys.sales(days), queryFn: ({ signal }) => panelApi.sales(days, signal) });
}

export function useOrders(status: OrderStatus | undefined, enabled = true) {
  return useInfiniteQuery({
    enabled,
    queryKey: panelKeys.orderList(status),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => panelApi.orders({ status, page: pageParam, limit: ORDERS_PAGE }, signal),
    getNextPageParam: (last, pages) => (pages.length * ORDERS_PAGE < last.total ? pages.length + 1 : undefined),
  });
}

export function useOrder(id: string) {
  return useQuery({ queryKey: panelKeys.order(id), queryFn: ({ signal }) => panelApi.order(id, signal) });
}

export type OrderAction = 'confirm' | 'fulfill' | 'cancel';

/**
 * Sin reintentos (la API no tiene idempotencia). «Confirmar» hace confirmar + facturar como la web;
 * si el pedido ya quedó confirmado en un intento anterior, solo factura.
 */
export function useOrderAction(order: Order) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: OrderAction) => {
      if (action === 'cancel') return panelApi.cancelOrder(order.id);
      if (action === 'confirm') {
        try {
          await panelApi.confirmOrder(order.id);
        } catch (error) {
          const current = await panelApi.order(order.id);
          if (current.status !== 'confirmed') throw error;
        }
      }
      return panelApi.fulfillOrder(order.id);
    },
    // Facturar suma ventas y cancelar devuelve stock: se refresca todo el panel.
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['panel'] }),
  });
}

export function useProducts(search: string) {
  return useInfiniteQuery({
    queryKey: panelKeys.products(search),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      panelApi.products({ search: search || undefined, page: pageParam, limit: PRODUCTS_PAGE }, signal),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
}

export function useProduct(id: string) {
  return useQuery({ queryKey: panelKeys.product(id), queryFn: ({ signal }) => panelApi.product(id, signal) });
}
