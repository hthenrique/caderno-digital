import { FormEvent, useEffect, useState } from 'react';
import { Plus, Trash2, CheckCircle2, RotateCcw, Pencil, X, UserPlus } from 'lucide-react';
import {
  createCustomer,
  createOrder,
  deleteOrder,
  getBrands,
  getCustomers,
  getOrders,
  markInstallmentPaid,
  markInstallmentPending,
  updateInstallment,
} from '../api/adminApi';
import {
  BrandGroup,
  BrandOrder,
  Customer,
  Installment,
  InstallmentInput,
} from '../types';
import { formatCurrency, formatDate, formatPhone } from '../utils/formatters';
import { StatusBadge } from '../components/StatusBadge';

interface DraftCustomerOrder {
  customerId: string;
  totalAmount: string;
  installmentsCount: number;
  firstDueDate: string;
  installments: InstallmentInput[];
}

function addMonthsIso(isoDate: string, monthsToAdd: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(y, m - 1 + monthsToAdd, d);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

function generateInstallments(total: number, count: number, firstDueDate: string): InstallmentInput[] {
  if (!total || total <= 0 || !count || count < 1 || !firstDueDate) return [];
  const baseCents = Math.floor((total * 100) / count);
  const remainderCents = Math.round(total * 100) - baseCents * count;
  return Array.from({ length: count }, (_, idx) => {
    const cents = idx === 0 ? baseCents + remainderCents : baseCents;
    return {
      installmentNumber: idx + 1,
      amount: Number((cents / 100).toFixed(2)),
      dueDate: addMonthsIso(firstDueDate, idx),
    };
  });
}

export function AdminOrdersPage() {
  const [orders, setOrders] = useState<BrandOrder[]>([]);
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Order Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [brandGroupId, setBrandGroupId] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [totalInvoiceAmount, setTotalInvoiceAmount] = useState('');
  const [orderDate, setOrderDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [draftItems, setDraftItems] = useState<DraftCustomerOrder[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick Add Customer inside Order Modal
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcCpf, setQcCpf] = useState('');

  // Edit Installment Modal
  const [editingInst, setEditingInst] = useState<Installment | null>(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDueDate, setEditDueDate] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [ordersData, brandsData, customersData] = await Promise.all([
        getOrders(),
        getBrands(true),
        getCustomers(),
      ]);
      setOrders(ordersData);
      setBrands(brandsData);
      setCustomers(customersData);
    } catch {
      setError('Erro ao carregar pedidos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openCreateModal() {
    const today = new Date().toISOString().slice(0, 10);
    const defaultDue = addMonthsIso(today, 1);
    setBrandGroupId(brands[0]?.id ? String(brands[0].id) : '');
    setOrderNumber('');
    setTotalInvoiceAmount('');
    setOrderDate(today);
    setNotes('');
    setDraftItems([
      {
        customerId: customers[0]?.id ? String(customers[0].id) : '',
        totalAmount: '',
        installmentsCount: 1,
        firstDueDate: defaultDue,
        installments: [],
      },
    ]);
    setFormError(null);
    setCreateOpen(true);
  }

  function updateDraftItem(index: number, patch: Partial<DraftCustomerOrder>, regenerate = false) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const updated = { ...item, ...patch };
        if (regenerate) {
          const total = parseFloat(updated.totalAmount) || 0;
          updated.installments = generateInstallments(total, updated.installmentsCount, updated.firstDueDate);
        }
        return updated;
      })
    );
  }

  function updateDraftInstallment(
    itemIndex: number,
    instIndex: number,
    field: 'amount' | 'dueDate',
    value: string
  ) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== itemIndex) return item;
        const nextInsts = item.installments.map((inst, iIdx) => {
          if (iIdx !== instIndex) return inst;
          return field === 'amount'
            ? { ...inst, amount: parseFloat(value) || 0 }
            : { ...inst, dueDate: value };
        });
        const newTotal = nextInsts.reduce((sum, x) => sum + x.amount, 0);
        return {
          ...item,
          installments: nextInsts,
          totalAmount: newTotal.toFixed(2),
        };
      })
    );
  }

  function addDraftCustomer() {
    const defaultDue = addMonthsIso(orderDate, 1);
    setDraftItems((prev) => [
      ...prev,
      {
        customerId: '',
        totalAmount: '',
        installmentsCount: 1,
        firstDueDate: defaultDue,
        installments: [],
      },
    ]);
  }

  function removeDraftCustomer(index: number) {
    setDraftItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleQuickCreateCustomer(e: FormEvent) {
    e.preventDefault();
    try {
      const created = await createCustomer({
        fullName: qcName,
        phone: qcPhone,
        cpf: qcCpf.trim() || undefined,
      });
      setCustomers((prev) => [...prev, created].sort((a, b) => a.fullName.localeCompare(b.fullName)));
      setQuickCustOpen(false);
      setQcName('');
      setQcPhone('');
      setQcCpf('');
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erro ao cadastrar cliente.');
    }
  }

  async function handleCreateOrder(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    if (!brandGroupId) {
      setFormError('Selecione uma marca.');
      return;
    }
    if (draftItems.length === 0) {
      setFormError('Adicione pelo menos uma cliente.');
      return;
    }

    setSaving(true);
    try {
      await createOrder({
        brandGroupId: Number(brandGroupId),
        orderNumber,
        totalInvoiceAmount: parseFloat(totalInvoiceAmount) || 0,
        orderDate,
        notes: notes.trim() || undefined,
        customerOrders: draftItems.map((item) => ({
          customerId: Number(item.customerId),
          totalAmount: parseFloat(item.totalAmount) || 0,
          installmentsCount: item.installmentsCount,
          firstDueDate: item.firstDueDate,
          installments: item.installments.length > 0 ? item.installments : undefined,
        })),
      });
      setCreateOpen(false);
      await loadAll();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Erro ao salvar pedido.');
    } finally {
      setSaving(false);
    }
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
          onClick={openCreateModal}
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

      {/* Modal Criar Pedido */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-3xl w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">Novo Pedido / Boleto Unificado</h3>
              <button
                onClick={() => setCreateOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateOrder} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1">Marca / Grupo *</label>
                  <select
                    required
                    value={brandGroupId}
                    onChange={(e) => setBrandGroupId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="">Selecione...</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Número do Pedido *</label>
                  <input
                    type="text"
                    required
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="Ex: 123456"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Valor do Boleto (Revendedora) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={totalInvoiceAmount}
                    onChange={(e) => setTotalInvoiceAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium mb-1">Data do Pedido *</label>
                  <input
                    type="date"
                    required
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Observações (opcional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Ciclo 15"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-semibold text-sm">Clientes Vinculadas</h4>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setQuickCustOpen(!quickCustOpen)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Cadastrar Cliente Rápido</span>
                    </button>
                    <button
                      type="button"
                      onClick={addDraftCustomer}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Adicionar Cliente</span>
                    </button>
                  </div>
                </div>

                {quickCustOpen && (
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <p className="text-xs font-semibold">Cadastro Rápido de Cliente</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        placeholder="Nome completo *"
                        value={qcName}
                        onChange={(e) => setQcName(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Celular com DDD *"
                        value={qcPhone}
                        onChange={(e) => setQcPhone(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                      <input
                        type="text"
                        placeholder="CPF (opcional)"
                        value={qcCpf}
                        onChange={(e) => setQcCpf(e.target.value)}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setQuickCustOpen(false)}
                        className="px-2.5 py-1 text-xs text-slate-500"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleQuickCreateCustomer}
                        className="px-3 py-1 rounded-lg bg-blue-700 text-white text-xs font-medium"
                      >
                        Salvar Cliente
                      </button>
                    </div>
                  </div>
                )}

                {draftItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium mb-1">Cliente *</label>
                        <select
                          required
                          value={item.customerId}
                          onChange={(e) => updateDraftItem(idx, { customerId: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                        >
                          <option value="">Selecione a cliente...</option>
                          {customers.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.fullName} ({formatPhone(c.phone)})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium mb-1">Valor (R$) *</label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={item.totalAmount}
                          onChange={(e) => updateDraftItem(idx, { totalAmount: e.target.value }, true)}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                        />
                      </div>

                      <div className="flex items-end gap-2">
                        <div className="flex-1">
                          <label className="block text-xs font-medium mb-1">Parcelas *</label>
                          <input
                            type="number"
                            min="1"
                            max="24"
                            required
                            value={item.installmentsCount}
                            onChange={(e) =>
                              updateDraftItem(idx, { installmentsCount: Number(e.target.value) || 1 }, true)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                          />
                        </div>
                        {draftItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeDraftCustomer(idx)}
                            className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg"
                            title="Remover cliente"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div>
                        <label className="block text-xs font-medium mb-1">1º Vencimento *</label>
                        <input
                          type="date"
                          required
                          value={item.firstDueDate}
                          onChange={(e) => updateDraftItem(idx, { firstDueDate: e.target.value }, true)}
                          className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                      </div>
                    </div>

                    {item.installments.length > 0 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                        {item.installments.map((inst, instIdx) => (
                          <div
                            key={inst.installmentNumber}
                            className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5"
                          >
                            <span className="font-semibold">
                              Parcela {inst.installmentNumber}/{item.installmentsCount}
                            </span>
                            <div className="flex gap-1.5">
                              <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                value={inst.amount}
                                onChange={(e) =>
                                  updateDraftInstallment(idx, instIdx, 'amount', e.target.value)
                                }
                                className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                              <input
                                type="date"
                                value={inst.dueDate}
                                onChange={(e) =>
                                  updateDraftInstallment(idx, instIdx, 'dueDate', e.target.value)
                                }
                                className="flex-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {saving ? 'Salvando...' : 'Lançar Pedido'}
                </button>
              </div>
            </form>
          </div>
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
