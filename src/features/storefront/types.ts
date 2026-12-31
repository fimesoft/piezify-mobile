export type CheckoutMode = 'whatsapp' | 'mercadopago' | 'none';

export interface StoreInfo {
  name: string;
  logoUrl: string | null;
  country: string | null;
  currencyCode: string | null;
  checkoutMode: CheckoutMode;
  whatsappNumber: string | null;
  whatsappMessage: string | null;
  deliveryCabaEnabled: boolean;
  pickupBranch: { name: string; address: string | null } | null;
  theme: Record<string, unknown>;
}

export interface StorefrontVariant {
  id: number;
  sku: string | null;
  attributes: Record<string, string>;
  position: number;
  price: number;
  inStock: boolean;
}

export interface StorefrontProduct {
  id: number;
  name: string;
  sku: string | null;
  imageUrl: string[];
  brand: { id: number; name: string } | null;
  productType: { id: number; name: string } | null;
  price: number;
  inStock: boolean;
  maxPrice?: number;
  variantsCount?: number;
  variants?: StorefrontVariant[];
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type QuoteLineStatus = 'ok' | 'unavailable' | 'insufficient_stock';

export interface QuoteLine {
  id: number;
  variantId?: number;
  attributes?: Record<string, string>;
  quantity: number;
  status: QuoteLineStatus;
  name?: string;
  brand?: string | null;
  imageUrl?: string | null;
  price?: number;
  lineTotal?: number;
  available?: number;
}

export interface StorefrontQuote {
  lines: QuoteLine[];
  total: number;
}
