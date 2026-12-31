import type { UserRole } from '@/features/auth/api';
import type { Amount, Paginated } from '@/features/panel/api';
import { request } from '@/shared/api/client';

const UPLOAD_TIMEOUT_MS = 60_000;

export type PaymentMethod = 'cash' | 'transfer' | 'card';

export interface Customer {
  id: string;
  name: string;
  lastname: string | null;
  doc: string | null;
  phone: string | null;
  email: string | null;
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: Amount;
  lineTotal: Amount;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  buyerName: string | null;
  buyerLastname: string | null;
  buyerDoc: string | null;
  buyerPhone: string | null;
  paymentMethod: string;
  sellerName?: string | null;
  status: string;
  subtotal: Amount;
  taxRate: Amount;
  taxAmount: Amount;
  total: Amount;
  notes: string | null;
  issuedAt: string;
  cancelledAt: string | null;
  items?: InvoiceItem[];
}

export interface InvoiceSummary {
  total: number;
  count: number;
  topItems: { description: string; quantity: number }[];
}

export interface CreateInvoicePayload {
  customerId?: string;
  buyerName?: string;
  buyerLastname?: string;
  buyerDoc?: string;
  buyerPhone?: string;
  paymentMethod: PaymentMethod;
  taxRate: number;
  notes?: string;
  items: { replacementId: string; description: string; quantity: number; unitPrice: number }[];
}

export interface VariantInput {
  id?: string;
  attributes?: Record<string, string>;
  sku?: string;
  price?: number;
  cost?: number | null;
  stock?: number;
  active?: boolean;
}

export interface ProductInput {
  name?: string;
  brandId?: number;
  productTypeId?: number;
  countryCode?: string;
  sku?: string;
  imageUrl?: string[];
  price?: number;
  cost?: number | null;
  stock?: number;
  active?: boolean;
  variants?: VariantInput[];
}

export interface Brand {
  id: number;
  name: string;
  isActive: boolean;
  isVerified: boolean;
}

export interface ProductType {
  id: number;
  name: string;
  isActive: boolean;
  isSystem: boolean;
}

export interface Country {
  id: number;
  name: string;
  code: string;
  currencyCode: string | null;
  active: boolean;
}

export interface BulkJob {
  jobId: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  total?: number;
  succeeded?: number;
  failed?: number;
  brandsCreated?: number;
  typeFallbackLines?: number[];
  errors?: { line: number; reason: string }[];
}

export interface Branch {
  id: string;
  name: string;
}

export interface UserRecord {
  id: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  branch?: { id: string; name: string } | null;
  active: boolean;
}

export type CheckoutMode = 'whatsapp' | 'mercadopago';

export interface TenantConfig {
  lowStockMax: number;
  normalStockMax: number;
  catalogEnabled: boolean;
  catalogBranchId: string | null;
  checkoutMode: CheckoutMode;
  whatsappNumber: string | null;
  whatsappMessage: string | null;
  subdomain: string | null;
}

export type TenantConfigInput = Partial<Omit<TenantConfig, 'subdomain' | 'catalogBranchId' | 'whatsappNumber' | 'whatsappMessage'>> & {
  catalogBranchId?: string;
  whatsappNumber?: string;
  whatsappMessage?: string;
};

export interface PickedFile {
  uri: string;
  name: string;
  mimeType: string;
}

function formData(file: PickedFile) {
  const body = new FormData();
  // React Native sube archivos locales con `{ uri, name, type }`; el tipo DOM no lo contempla.
  body.append('file', { uri: file.uri, name: file.name, type: file.mimeType } as unknown as Blob);
  return body;
}

const id = (value: string | number) => encodeURIComponent(String(value));

export const manageApi = {
  customers: (q: string, signal?: AbortSignal) => request<Customer[]>('/customers', { query: { q }, signal }),
  createInvoice: (payload: CreateInvoicePayload) => request<Invoice>('/invoices', { method: 'POST', body: payload }),
  invoices: (query: { from?: string; to?: string; page: number; limit: number }, signal?: AbortSignal) =>
    request<{ data: Invoice[]; total: number }>('/invoices', { query, signal }),
  invoiceSummary: (from: string, to: string, signal?: AbortSignal) =>
    request<InvoiceSummary>('/invoices/summary', { query: { from, to }, signal }),
  invoice: (invoiceId: string, signal?: AbortSignal) => request<Invoice>(`/invoices/${id(invoiceId)}`, { signal }),
  cancelInvoice: (invoiceId: string) => request<Invoice>(`/invoices/${id(invoiceId)}/cancel`, { method: 'PATCH' }),

  createProduct: (input: ProductInput) => request<{ id: string }>('/products', { method: 'POST', body: input }),
  updateProduct: (productId: string, input: ProductInput) =>
    request<{ id: string }>(`/products/${id(productId)}`, { method: 'PATCH', body: input }),
  deleteProduct: (productId: string) => request<unknown>(`/products/${id(productId)}`, { method: 'DELETE' }),
  uploadImage: (file: PickedFile) =>
    request<{ url: string }>('/upload', { method: 'POST', query: { folder: 'replacements' }, body: formData(file), timeoutMs: UPLOAD_TIMEOUT_MS }),
  bulkUpload: (file: PickedFile) =>
    request<{ jobId: string }>('/products/bulk-upload', { method: 'POST', body: formData(file), timeoutMs: UPLOAD_TIMEOUT_MS }),
  bulkStatus: (jobId: string, signal?: AbortSignal) => request<BulkJob>(`/products/bulk-upload/${id(jobId)}/status`, { signal }),

  brands: (query: { search?: string; page: number; limit: number }, signal?: AbortSignal) =>
    request<Paginated<Brand>>('/brands', { query, signal }),
  createBrand: (name: string) => request<Brand>('/brands', { method: 'POST', body: { name } }),
  deleteBrand: (brandId: number) => request<unknown>(`/brands/${id(brandId)}`, { method: 'DELETE' }),
  productTypes: (query: { search?: string; onlyMine?: boolean; isActive?: boolean; page: number; limit: number }, signal?: AbortSignal) =>
    request<Paginated<ProductType>>('/products-types', { query, signal }),
  deleteProductType: (typeId: number) => request<unknown>(`/products-types/${id(typeId)}`, { method: 'DELETE' }),
  countries: (query: { search?: string; page: number; limit: number }, signal?: AbortSignal) =>
    request<Paginated<Country>>('/countries', { query, signal }),
  deleteCountry: (countryId: number) => request<unknown>(`/countries/${id(countryId)}`, { method: 'DELETE' }),

  branches: (signal?: AbortSignal) => request<Branch[]>('/branches', { signal }),
  users: (signal?: AbortSignal) => request<UserRecord[]>('/users', { signal }),
  inviteUser: (payload: { email: string; role: Exclude<UserRole, 'GOD'>; branchId?: string }) =>
    request<{ message: string }>('/auth/invite', { method: 'POST', body: payload }),
  updateUser: (userId: string, payload: { role?: UserRole; active?: boolean; branchId?: string }) =>
    request<UserRecord>(`/users/${id(userId)}`, { method: 'PATCH', body: payload }),
  deleteUser: (userId: string) => request<unknown>(`/users/${id(userId)}`, { method: 'DELETE' }),

  config: (signal?: AbortSignal) => request<TenantConfig>('/config', { signal }),
  updateConfig: (input: TenantConfigInput) => request<TenantConfig>('/config', { method: 'PATCH', body: input }),
};
