import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, CheckCircle2, RotateCcw, Pencil, X } from 'lucide-react';
import {
  deleteOrder,
  getOrders,
  markInstallmentPaid,
  markInstallmentPending,
  updateInstallment,
} from '../api/adminApi';
import { BrandOrder, Installment } from '../types';
import { formatCurrency, formatDate, formatPhone } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';
import { clearOrderDraft } from '../utils/orderDraft';

export function AdminOrdersPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<BrandOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit Installment Modal
  const [editingInst, setEditingInst] = useState<Installment | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const ordersData = await getOrders();
      setOrders(ordersData);
    } catch {
      setError('Erro ao carregar pedidos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function handleStartNewOrder() {
    clearOrderDraft();
    navigate('/admin/pedidos/novo');
  }

  async function handleTogglePaid(inst: Installment) {
    try {
      if (inst.paidAt) {
        await markInstallmentPending(inst.id);
      } else {
        await markInstallmentPaid(inst.id);
      }
      await loadAll();
    } catch {
      alert('Erro ao atualizar parcela.');
    }
  }

  async function handleSaveInstallmentEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingInst) return;
    try {
      await updateInstallment(editingInst.id, {
        amount: parseFloat(editAmount),
        dueDate: editDueDate,
      });
      setEditingInst(null);
      await loadAll();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erro ao editar parcela.');
    }
  }

  async function handleDeleteOrder(order: BrandOrder) {
    if (!window.confirm(`Excluir o pedido #${order.orderNumber} (${order.brandGroupName})?`)) return;
    try {
      await deleteOrder(order.id);
      await loadAll();
    } catch {
      alert('Erro ao excluir pedido.');
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Pedidos & Boletos</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Lance boletos unificados e controle as parcelas das clientes
          </p>
        </div>
        <button
          onClick={handleStartNewOrder}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Pedido / Boleto</span>
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando pedidos...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          Nenhum pedido lançado ainda. Clique em &ldquo;Novo Pedido / Boleto&rdquo; para começar.
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
            >
              <div className="p-5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                    {order.brandGroupName}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                    Pedido #{order.orderNumber}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Data: {formatDate(order.orderDate)} • Boleto da revendedora:{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {formatCurrency(order.totalInvoiceAmount)}
                    </strong>
                    {order.notes ? ` • ${order.notes}` : ''}
                  </p>
                </div>

                <button
                  onClick={() => handleDeleteOrder(order)}
                  title="Excluir pedido"
                  className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {order.customerOrders.map((co) => (
                  <div key={co.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-slate-100">
                          {co.customerName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatPhone(co.customerPhone)} • Total: {formatCurrency(co.totalAmount)} ({co.installmentsCount}x)
                        </p>
                      </div>
                      <StatusBadge status={co.status} />
                    </div>

                    {co.items && co.items.length > 0 && (
                      <div className="mb-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/30 border border-slate-200/80 dark:border-slate-800">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                          Produtos
                        </p>
                        <ul className="space-y-1 text-xs">
                          {co.items.map((prod) => (
                            <li key={prod.id} className="flex items-center justify-between gap-2">
                              <span className="text-slate-700 dark:text-slate-300">
                                {prod.quantity}x{' '}
                                {prod.productCode ? `[${prod.productCode}] ` : ''}
                                {prod.productName}{' '}
                                <span className="text-slate-400">
                                  ({formatCurrency(prod.unitPrice)} un.)
                                </span>
                              </span>
                              <span className="font-semibold text-slate-900 dark:text-slate-100">
                                {formatCurrency(prod.totalPrice)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {co.installments.map((inst) => (
                        <div
                          key={inst.id}
                          className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                {inst.installmentNumber}/{inst.totalInstallments}
                              </span>
                              <StatusBadge status={inst.status} feminine />
                            </div>
                            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1">
                              {formatCurrency(inst.amount)}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              Venc: {formatDate(inst.dueDate)}
                              {inst.paidAt ? ` • Pago ${formatDate(inst.paidAt)}` : ''}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => {
                                setEditingInst(inst);
                                setEditAmount(String(inst.amount));
                                setEditDueDate(inst.dueDate);
                              }}
                              title="Editar parcela"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleTogglePaid(inst)}
                              title={inst.paidAt ? 'Reverter para Pendente' : 'Marcar como Paga'}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                inst.paidAt
                                  ? 'bg-slate-200/80 hover:bg-slate-300 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {inst.paidAt ? (
                                <>
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  <span>Reverter</span>
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Pagar</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Editar Parcela */}
      {editingInst && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">
                Editar Parcela {editingInst.installmentNumber}/{editingInst.totalInstallments}
              </h3>
              <button
                onClick={() => setEditingInst(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveInstallmentEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Valor (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={editAmount}
                  onChange={(e) => setEditAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Data de Vencimento</label>
                <input
                  type="date"
                  required
                  value={editDueDate}
                  onChange={(e) => setEditDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingInst(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
