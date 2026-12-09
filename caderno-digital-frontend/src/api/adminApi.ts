import { api } from './client';
import {
  BrandGroup,
  BrandOrder,
  CreateBrandOrderPayload,
  Customer,
  CustomerImportResponse,
  DashboardSummary,
  ExtractedInvoice,
  Installment,
  Product,
} from '../types';

export async function loginAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const { data } = await api.post<{ token: string; email: string }>('/auth/login', { email, password });
  return data;
}

export async function getAdminSetupStatus(): Promise<{ adminExists: boolean }> {
  const { data } = await api.get<{ adminExists: boolean }>('/auth/setup-status');
  return data;
}

export async function setupAdmin(email: string, password: string): Promise<{ token: string; email: string }> {
  const { data } = await api.post<{ token: string; email: string }>('/auth/setup', { email, password });
  return data;
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const { data } = await api.get<DashboardSummary>('/admin/dashboard');
  return data;
}

export async function getBrands(activeOnly = false): Promise<BrandGroup[]> {
  const { data } = await api.get<BrandGroup[]>('/admin/brands', { params: { activeOnly } });
  return data;
}

export async function createBrand(payload: { name: string; active?: boolean }): Promise<BrandGroup> {
  const { data } = await api.post<BrandGroup>('/admin/brands', payload);
  return data;
}

export async function updateBrand(id: number, payload: { name: string; active: boolean }): Promise<BrandGroup> {
  const { data } = await api.put<BrandGroup>(`/admin/brands/${id}`, payload);
  return data;
}

export async function deleteBrand(id: number): Promise<void> {
  await api.delete(`/admin/brands/${id}`);
}

export async function getCustomers(): Promise<Customer[]> {
  const { data } = await api.get<Customer[]>('/admin/customers');
  return data;
}

export async function createCustomer(payload: { fullName: string; phone: string; cpf?: string }): Promise<Customer> {
  const { data } = await api.post<Customer>('/admin/customers', payload);
  return data;
}

export async function importCustomers(
  contacts: Array<{ fullName: string; phone: string; cpf?: string }>
): Promise<CustomerImportResponse> {
  const { data } = await api.post<CustomerImportResponse>('/admin/customers/import', { contacts });
  return data;
}

export async function updateCustomer(
  id: number,
  payload: { fullName: string; phone: string; cpf?: string }
): Promise<Customer> {
  const { data } = await api.put<Customer>(`/admin/customers/${id}`, payload);
  return data;
}

export async function deleteCustomer(id: number): Promise<void> {
  await api.delete(`/admin/customers/${id}`);
}

export async function getOrders(): Promise<BrandOrder[]> {
  const { data } = await api.get<BrandOrder[]>('/admin/orders');
  return data;
}

export async function createOrder(payload: CreateBrandOrderPayload): Promise<BrandOrder> {
  const { data } = await api.post<BrandOrder>('/admin/orders', payload);
  return data;
}

export async function extractInvoiceFromImage(file: File): Promise<ExtractedInvoice> {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post<ExtractedInvoice>('/admin/orders/extract-from-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

export async function deleteOrder(id: number): Promise<void> {
  await api.delete(`/admin/orders/${id}`);
}

export async function getProducts(query?: string): Promise<Product[]> {
  const { data } = await api.get<Product[]>('/admin/products', {
    params: query && query.trim() ? { query: query.trim() } : undefined,
  });
  return data;
}

export interface ProductPayload {
  productCode: string;
  productName: string;
  resellerUnitPrice?: number | null;
  saleUnitPrice?: number | null;
}

export async function createProduct(payload: ProductPayload): Promise<Product> {
  const { data } = await api.post<Product>('/admin/products', payload);
  return data;
}

export async function updateProduct(id: number, payload: ProductPayload): Promise<Product> {
  const { data } = await api.put<Product>(`/admin/products/${id}`, payload);
  return data;
}

export async function deleteProduct(id: number): Promise<void> {
  await api.delete(`/admin/products/${id}`);
}

export async function markInstallmentPaid(id: number): Promise<Installment> {
  const { data } = await api.patch<Installment>(`/admin/installments/${id}/pay`);
  return data;
}

export async function markInstallmentPending(id: number): Promise<Installment> {
  const { data } = await api.patch<Installment>(`/admin/installments/${id}/unpay`);
  return data;
}

export async function updateInstallment(
  id: number,
  payload: { amount: number; dueDate: string }
): Promise<Installment> {
  const { data } = await api.put<Installment>(`/admin/installments/${id}`, payload);
  return data;
}
