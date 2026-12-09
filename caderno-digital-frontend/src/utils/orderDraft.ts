import { ExtractedInvoiceItem, InstallmentInput } from '../types';

export interface DraftOrderProduct {
  productCode: string;
  productName: string;
  quantity: number;
  unitPrice: string;
}

export interface DraftCustomerOrder {
  customerId: string;
  totalAmount: string;
  installmentsCount: number;
  firstDueDate: string;
  products: DraftOrderProduct[];
  installments: InstallmentInput[];
}

export interface OrderWizardDraft {
  brandGroupId: string;
  cycleName: string;
  orderNumber: string;
  totalInvoiceAmount: string;
  orderDate: string;
  orderInstallmentsCount: number;
  orderBaseDays: number;
  notes: string;
  invoiceItems: ExtractedInvoiceItem[];
  draftItems: DraftCustomerOrder[];
}

const DRAFT_STORAGE_KEY = 'caderno_digital_order_draft_v1';

export function addDaysIso(isoDate: string, daysToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1, d + daysToAdd);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function generateInstallmentsByBase(
  total: number,
  count: number,
  orderDate: string,
  baseDays: number
): InstallmentInput[] {
  if (!total || total <= 0 || !count || count < 1 || !orderDate) return [];
  const baseCents = Math.floor((total * 100) / count);
  const remainderCents = Math.round(total * 100) - baseCents * count;
  return Array.from({ length: count }, (_, idx) => {
    const cents = idx === 0 ? baseCents + remainderCents : baseCents;
    return {
      installmentNumber: idx + 1,
      amount: Number((cents / 100).toFixed(2)),
      dueDate: addDaysIso(orderDate, baseDays * (idx + 1)),
    };
  });
}

export function createEmptyOrderDraft(defaultBrandId = ''): OrderWizardDraft {
  const today = new Date().toISOString().slice(0, 10);
  return {
    brandGroupId: defaultBrandId,
    cycleName: '',
    orderNumber: '',
    totalInvoiceAmount: '',
    orderDate: today,
    orderInstallmentsCount: 1,
    orderBaseDays: 27,
    notes: '',
    invoiceItems: [],
    draftItems: [],
  };
}

export function loadOrderDraft(): OrderWizardDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as OrderWizardDraft;
  } catch {
    return null;
  }
}

export function saveOrderDraft(draft: OrderWizardDraft): void {
  sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
}

export function clearOrderDraft(): void {
  sessionStorage.removeItem(DRAFT_STORAGE_KEY);
}
