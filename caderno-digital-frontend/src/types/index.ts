export type PaymentStatus = 'PAID' | 'PENDING' | 'OVERDUE';

export interface PublicInstallment {
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: PaymentStatus;
}

export interface PublicCustomerOrder {
  id: number;
  brandGroupName: string;
  orderNumber: string;
  orderDate: string;
  totalAmount: number;
  installmentsCount: number;
  status: PaymentStatus;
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

export interface Installment {
  id: number;
  installmentNumber: number;
  totalInstallments: number;
  amount: number;
  dueDate: string;
  paidAt: string | null;
  status: PaymentStatus;
}

export interface CustomerOrder {
  id: number;
  customerId: number;
  customerName: string;
  customerPhone: string;
  totalAmount: number;
  installmentsCount: number;
  status: PaymentStatus;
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

export interface CustomerOrderInput {
  customerId: number;
  totalAmount: number;
  installmentsCount: number;
  firstDueDate?: string;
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
