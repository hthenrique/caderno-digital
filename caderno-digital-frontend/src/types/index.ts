export type PaymentStatus = 'PAID' | 'PENDING' | 'OVERDUE';

export interface PublicInstallment {
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: PaymentStatus;
}

export interface PublicOrderItem {
  productCode?: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface PublicCustomerOrder {
  id: number;
  brandGroupName: string;
  orderNumber: string;
  orderDate: string;
  notes?: string | null;
  totalAmount: number;
  installmentsCount: number;
  status: PaymentStatus;
  items: PublicOrderItem[];
  installments: PublicInstallment[];
}

export interface PublicCustomerLookup {
  firstName: string;
  orders: PublicCustomerOrder[];
}

export interface DashboardSummary {
  totalReceived: number;
  totalToReceive: number;
  overdueInstallmentsCount: number;
  overdueAmount: number;
  customersWithPendingCount: number;
}

export interface BrandGroup {
  id: number;
  code: string;
  name: string;
  active: boolean;
}

export interface Customer {
  id: number;
  fullName: string;
  phone: string;
  cpf: string | null;
}

export interface Product {
  id: number;
  productCode: string;
  productName: string;
  resellerUnitPrice: number | null;
  saleUnitPrice: number | null;
  updatedAt: string;
}

export interface CustomerImportResponse {
  created: Customer[];
  skippedDuplicates: string[];
  errors: string[];
}

export interface Installment {
  id: number;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: PaymentStatus;
}

export interface CustomerOrderItem {
  id: number;
  productCode?: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface CustomerOrder {
  id: number;
  customerId: number;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  installmentsCount: number;
  status: PaymentStatus;
  items: CustomerOrderItem[];
  installments: Installment[];
}

export interface BrandOrder {
  id: number;
  brandGroupId: number;
  brandGroupName: string;
  orderNumber: string;
  totalInvoiceAmount: number;
  orderDate: string;
  notes: string | null;
  customerOrders: CustomerOrder[];
}

export interface InstallmentInput {
  installmentNumber: number;
  amount: number;
  dueDate: string;
}

export interface CustomerOrderItemInput {
  productCode?: string;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface ExtractedInvoiceItem {
  productCode: string | null;
  productName: string;
  quantity: number;
  unitPrice: number | null;
  resellerUnitPrice?: number | null;
  clientUnitPrice?: number;
}

export interface ExtractedInvoice {
  orderNumber: string | null;
  orderDate: string | null;
  totalInvoiceAmount: number | null;
  items: ExtractedInvoiceItem[];
}

export interface CustomerOrderInput {
  customerId: number;
  totalAmount: number;
  installmentsCount: number;
  firstDueDate?: string;
  items?: CustomerOrderItemInput[];
  installments?: InstallmentInput[];
}

export interface CreateBrandOrderPayload {
  brandGroupId: number;
  orderNumber: string;
  totalInvoiceAmount: number;
  orderDate: string;
  notes?: string;
  customerOrders: CustomerOrderInput[];
}
