import { request } from '@/shared/api/client';
import type { Paginated, StoreInfo, StorefrontProduct, StorefrontQuote } from './types';

const base = (store: string) => `/storefront/catalog/${encodeURIComponent(store)}`;

export interface ProductsQuery {
  q?: string;
  productTypeId?: number;
  brandId?: number;
  page?: number;
  limit?: number;
}

export interface QuoteItem {
  id: number;
  variantId?: number;
  quantity: number;
}

export const storefrontApi = {
  store: (store: string, signal?: AbortSignal) => request<StoreInfo>(base(store), { signal }),
  products: (store: string, query: ProductsQuery, signal?: AbortSignal) =>
    request<Paginated<StorefrontProduct>>(`${base(store)}/products`, { query: { ...query }, signal }),
  product: (store: string, id: number, signal?: AbortSignal) =>
    request<StorefrontProduct>(`${base(store)}/products/${id}`, { signal }),
  quote: (store: string, items: QuoteItem[], signal?: AbortSignal) =>
    request<StorefrontQuote>(`${base(store)}/quote`, { method: 'POST', body: { items }, signal }),
};
