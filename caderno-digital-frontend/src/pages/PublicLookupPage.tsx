import { FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShoppingBag, Calendar, Lock } from 'lucide-react';
import { lookupCustomerOrders } from '../api/publicApi';
import { PublicCustomerLookup } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

export function PublicLookupPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PublicCustomerLookup | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    const digits = query.replace(/\D/g, '');
    if (digits.length < 10 || digits.length > 11) {
      setError('Digite um celular com DDD (10 ou 11 dígitos) ou CPF válido.');
      return;
    }

    setLoading(true);
    try {
      const data = await lookupCustomerOrders(query);
      setResult(data);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Não foi possível consultar seus pedidos no momento.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <span className="font-bold text-slate-900 dark:text-slate-100">Caderno Digital</span>
          </div>
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-xl w-full mx-auto px-4 py-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Consulte seus pedidos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Informe seu <strong>Celular com DDD</strong> ou <strong>CPF</strong> para acompanhar suas parcelas e vencimentos.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              inputMode="numeric"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="(11) 99999-9999 ou CPF"
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-medium transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>{loading ? 'Buscando...' : 'Consultar'}</span>
            </button>
          </form>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

        {result && (
          <section className="mt-6 space-y-4">
            <div className="px-1">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Olá, {result.firstName}!
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {result.orders.length === 0
                  ? 'Você ainda não possui pedidos registrados.'
                  : `Encontramos ${result.orders.length} pedido(s) em seu nome.`}
              </p>
            </div>

            {result.orders.map((order) => {
              const pendingInstallments = order.installments.filter((i) => !i.paidAt);
              const amountOwed = pendingInstallments.reduce((sum, i) => sum + i.amount, 0);
              const cycleText = order.notes
                ? order.notes.split('•')[0].trim()
                : null;

              return (
                <article
                  key={order.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 overflow-hidden"
                >
                  <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                        {order.brandGroupName}
                      </span>
                      <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                        {cycleText ? cycleText : `Pedido #${order.orderNumber}`}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Pedido #{order.orderNumber} • {formatDate(order.orderDate)}</span>
                      </p>
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300 mt-1.5">
                        {pendingInstallments.length === 0
                          ? 'Todas as parcelas pagas'
                          : `Faltam ${pendingInstallments.length} de ${order.installmentsCount} parcela(s)`}
                      </p>
                    </div>
                    <div className="text-right">
                      <StatusBadge status={order.status} />
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {pendingInstallments.length === 0 ? 'Total pago' : 'Você deve'}
                      </p>
                      <p className="text-lg font-bold text-slate-900 dark:text-slate-100">
                        {formatCurrency(pendingInstallments.length === 0 ? order.totalAmount : amountOwed)}
                      </p>
                      {pendingInstallments.length > 0 && amountOwed !== order.totalAmount && (
                        <p className="text-[11px] text-slate-400">
                          Total do pedido: {formatCurrency(order.totalAmount)}
                        </p>
                      )}
                    </div>
                  </div>

                  {order.items && order.items.length > 0 && (
                    <div className="px-5 py-3 bg-slate-50/70 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Produtos
                      </p>
                      <ul className="space-y-1 text-sm">
                        {order.items.map((item, idx) => (
                          <li key={idx} className="flex items-center justify-between gap-2">
                            <span className="text-slate-700 dark:text-slate-300">
                              {item.quantity}x{' '}
                              {item.productCode ? `[${item.productCode}] ` : ''}
                              {item.productName}{' '}
                              <span className="text-xs text-slate-400">
                                ({formatCurrency(item.unitPrice)} un.)
                              </span>
                            </span>
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              {formatCurrency(item.totalPrice)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {order.installments.map((inst) => (
                      <div
                        key={inst.installmentNumber}
                        className="px-5 py-3 flex items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            Parcela {inst.installmentNumber}/{inst.totalInstallments}
                          </span>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            Vencimento: {formatDate(inst.dueDate)}
                            {inst.paidAt ? ` • Pago em ${formatDate(inst.paidAt)}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatCurrency(inst.amount)}
                          </span>
                          <StatusBadge status={inst.status} feminine />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </main>
    </div>
  );
}
