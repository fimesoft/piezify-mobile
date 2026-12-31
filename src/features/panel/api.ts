import { request } from '@/shared/api/client';

/** Postgres `numeric` llega como string: se convierte con `toAmount` antes de mostrarlo. */
export type Amount = number | string;
export const toAmount = (value: Amount | null | undefined) => Number(value ?? 0) || 0;

export type OrderStatus = 'pending' | 'confirmed' | 'fulfilled' | 'cancelled';

export interface OrderItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: Amount;
  lineTotal: Amount;
}

export interface Order {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  buyerName: string | null;
  buyerLastname: string | null;
  buyerDoc: string | null;
  buyerPhone: string | null;
  buyerEmail?: string | null;
  subtotal: Amount;
  taxRate: Amount;
  taxAmount: Amount;
  total: Amount;
  notes: string | null;
  invoiceId: string | null;
  createdAt: string;
  source?: 'panel' | 'storefront';
  paymentStatus?: string;
  deliveryMethod?: 'pickup' | 'delivery' | null;
  deliveryAddress?: { street: string; number: string; floorApt: string | null; postalCode: string; notes: string | null } | null;
  items?: OrderItem[];
}

export interface OrdersQuery {
  status?: OrderStatus;
  page: number;
  limit: number;
}

export interface DashboardStats {
  users: { total: number; active: number };
  replacements: {
    total: number;
    active: number;
    inactive: number;
    totalStock?: number;
    capitalInvested?: number;
    potentialSalesValue?: number;
    profitMargin?: { amount: number; percentage: number | null };
    withoutCost?: number;
  };
  orders: { total: number; pending: number; confirmed: number; fulfilled: number; cancelled: number };
  invoices: { total: number };
}

export interface SaleDay {
  date: string;
  total: number;
}

export interface ProductVariant {
  id: string;
  variantId: number;
  sku: string | null;
  attributes: Record<string, string>;
  price: Amount;
  stock: number;
  active: boolean;
}

export interface Product {
  id: string;
  globalReplacement: {
    id: number;
    name: string;
    sku: string | null;
    imageUrl: string[];
    brand: { name: string } | null;
    productType?: { name: string } | null;
  };
  price: Amount;
  stock: number;
  active: boolean;
  branch: { name: string } | null;
  variantsCount?: number;
  totalStock?: number;
  minPrice?: Amount;
  maxPrice?: Amount;
  variants?: ProductVariant[];
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const panelApi = {
  dashboard: (signal?: AbortSignal) => request<DashboardStats>('/stats/dashboard', { signal }),
  sales: (days: number, signal?: AbortSignal) => request<SaleDay[]>('/stats/sales', { query: { days }, signal }),
  orders: (query: OrdersQuery, signal?: AbortSignal) =>
    request<{ data: Order[]; total: number }>('/orders', { query: { ...query }, signal }),
  order: (id: string, signal?: AbortSignal) => request<Order>(`/orders/${encodeURIComponent(id)}`, { signal }),
  confirmOrder: (id: string) => request<{ id: string; status: string }>(`/orders/${encodeURIComponent(id)}/confirm`, { method: 'PATCH' }),
  fulfillOrder: (id: string) => request<{ id: string; status: string }>(`/orders/${encodeURIComponent(id)}/fulfill`, { method: 'POST' }),
  cancelOrder: (id: string) => request<Order>(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),
  products: (query: { search?: string; page: number; limit: number }, signal?: AbortSignal) =>
    request<Paginated<Product>>('/products', { query: { ...query, groupByProduct: true }, signal }),
  product: (id: string, signal?: AbortSignal) => request<Product>(`/products/${encodeURIComponent(id)}`, { signal }),
};
