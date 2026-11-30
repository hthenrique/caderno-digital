import { PaymentStatus } from '../types';

interface StatusBadgeProps {
  status: PaymentStatus;
  feminine?: boolean;
}

const LABELS: Record<PaymentStatus, { m: string; f: string }> = {
  PAID: { m: 'Pago', f: 'Paga' },
  PENDING: { m: 'Pendente', f: 'Pendente' },
  OVERDUE: { m: 'Vencido', f: 'Vencida' },
};

const STYLES: Record<PaymentStatus, string> = {
  PAID: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  OVERDUE: 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
};

export function StatusBadge({ status, feminine = false }: StatusBadgeProps) {
  const label = feminine ? LABELS[status].f : LABELS[status].m;
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${STYLES[status]}`}
    >
      {label}
    </span>
  );
}
