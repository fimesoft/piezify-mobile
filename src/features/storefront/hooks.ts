import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { storefrontApi } from './api';

export const PAGE_SIZE = 24;

export const storefrontKeys = {
  store: (store: string) => ['storefront', store, 'info'] as const,
  products: (store: string, q: string) => ['storefront', store, 'products', q] as const,
  product: (store: string, id: number) => ['storefront', store, 'product', id] as const,
};

export function useStoreInfo(store: string) {
  return useQuery({
    queryKey: storefrontKeys.store(store),
    queryFn: ({ signal }) => storefrontApi.store(store, signal),
    staleTime: 5 * 60_000,
  });
}

export function useStoreProducts(store: string, q: string) {
  return useInfiniteQuery({
    queryKey: storefrontKeys.products(store, q),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      storefrontApi.products(store, { q: q || undefined, page: pageParam, limit: PAGE_SIZE }, signal),
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
}

export function useStoreProduct(store: string, id: number) {
  return useQuery({
    queryKey: storefrontKeys.product(store, id),
    queryFn: ({ signal }) => storefrontApi.product(store, id, signal),
  });
}
