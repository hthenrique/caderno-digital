import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Plus, Trash2, UserPlus, X } from 'lucide-react';
import { createCustomer, createOrder, getBrands, getCustomers } from '../api/adminApi';
import { BrandGroup, Customer, ExtractedInvoiceItem } from '../types';
import { formatCurrency, formatDate, formatPhone } from '../utils/formatters';
import {
  addDaysIso,
  clearOrderDraft,
  DraftCustomerOrder,
  DraftOrderProduct,
  generateInstallmentsByBase,
  loadOrderDraft,
  OrderWizardDraft,
  saveOrderDraft,
} from '../utils/orderDraft';

export function AdminNewOrderStep2Page() {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<OrderWizardDraft | null>(() => loadOrderDraft());
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick Add Customer
  const [quickCustOpen, setQuickCustOpen] = useState(false);
  const [qcName, setQcName] = useState('');
  const [qcPhone, setQcPhone] = useState('');
  const [qcCpf, setQcCpf] = useState('');

  useEffect(() => {
    if (!draft || !draft.brandGroupId || !draft.cycleName.trim() || !draft.orderNumber.trim()) {
      navigate('/admin/pedidos/novo', { replace: true });
      return;
    }

    let active = true;
    Promise.all([getBrands(true), getCustomers()])
      .then(([brandsData, customersData]) => {
        if (!active) return;
        setBrands(brandsData);
        setCustomers(customersData);
        setDraft((prev) => {
          if (!prev) return prev;
          if (prev.draftItems.length > 0) return prev;
          const firstDue = addDaysIso(prev.orderDate, prev.orderBaseDays);
          const next: OrderWizardDraft = {
            ...prev,
            draftItems: [
              {
                customerId: customersData[0]?.id ? String(customersData[0].id) : '',
                totalAmount: '',
                installmentsCount: prev.orderInstallmentsCount,
                firstDueDate: firstDue,
                products: [{ productCode: '', productName: '', quantity: 1, unitPrice: '' }],
                installments: [],
              },
            ],
          };
          saveOrderDraft(next);
          return next;
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  if (!draft) return null;

  const currentDraft = draft;

  function setDraftItems(updater: (prev: DraftCustomerOrder[]) => DraftCustomerOrder[]) {
    setDraft((prev) => {
      if (!prev) return prev;
      const next: OrderWizardDraft = {
        ...prev,
        draftItems: updater(prev.draftItems),
      };
      saveOrderDraft(next);
      return next;
    });
  }

  function updateDraftItem(index: number, patch: Partial<DraftCustomerOrder>, regenerate = false) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== index) return item;
        const updated = { ...item, ...patch };
        if (regenerate) {
          const total = parseFloat(updated.totalAmount) || 0;
          updated.installments = generateInstallmentsByBase(
            total,
            currentDraft.orderInstallmentsCount,
            currentDraft.orderDate,
            currentDraft.orderBaseDays
          );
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
    const defaultDue = addDaysIso(currentDraft.orderDate, currentDraft.orderBaseDays);
    setDraftItems((prev) => [
      ...prev,
      {
        customerId: '',
        totalAmount: '',
        installmentsCount: currentDraft.orderInstallmentsCount,
        firstDueDate: defaultDue,
        products: [{ productCode: '', productName: '', quantity: 1, unitPrice: '' }],
        installments: [],
      },
    ]);
  }

  function removeDraftCustomer(index: number) {
    setDraftItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  function addDraftProduct(customerIdx: number) {
    setDraftItems((prev) =>
      prev.map((item, idx) =>
        idx === customerIdx
          ? {
              ...item,
              products: [...item.products, { productCode: '', productName: '', quantity: 1, unitPrice: '' }],
            }
          : item
      )
    );
  }

  function assignInvoiceItemToCustomer(customerIdx: number, invItem: ExtractedInvoiceItem) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== customerIdx) return item;
        const hasOnlyEmptyRow =
          item.products.length === 1 &&
          item.products[0].productName.trim() === '' &&
          item.products[0].unitPrice === '';
        const newProd: DraftOrderProduct = {
          productCode: invItem.productCode || '',
          productName: invItem.productName,
          quantity: 1,
          unitPrice:
            invItem.clientUnitPrice && invItem.clientUnitPrice > 0
              ? String(invItem.clientUnitPrice)
              : '',
        };
        const nextProducts = hasOnlyEmptyRow ? [newProd] : [...item.products, newProd];
        const total = nextProducts.reduce(
          (sum, p) => sum + (p.quantity || 0) * (parseFloat(p.unitPrice) || 0),
          0
        );
        return {
          ...item,
          products: nextProducts,
          totalAmount: total > 0 ? total.toFixed(2) : item.totalAmount,
          installments:
            total > 0
              ? generateInstallmentsByBase(
                  total,
                  currentDraft.orderInstallmentsCount,
                  currentDraft.orderDate,
                  currentDraft.orderBaseDays
                )
              : item.installments,
        };
      })
    );
  }

  function removeDraftProduct(customerIdx: number, productIdx: number) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== customerIdx) return item;
        const nextProducts = item.products.filter((_, pIdx) => pIdx !== productIdx);
        const total = nextProducts.reduce(
          (sum, p) => sum + (p.quantity || 0) * (parseFloat(p.unitPrice) || 0),
          0
        );
        return {
          ...item,
          products: nextProducts,
          totalAmount: total > 0 ? total.toFixed(2) : '',
          installments:
            total > 0
              ? generateInstallmentsByBase(
                  total,
                  currentDraft.orderInstallmentsCount,
                  currentDraft.orderDate,
                  currentDraft.orderBaseDays
                )
              : [],
        };
      })
    );
  }

  function updateDraftProduct(
    customerIdx: number,
    productIdx: number,
    patch: Partial<DraftOrderProduct>
  ) {
    setDraftItems((prev) =>
      prev.map((item, idx) => {
        if (idx !== customerIdx) return item;
        const nextProducts = item.products.map((p, pIdx) =>
          pIdx === productIdx ? { ...p, ...patch } : p
        );
        const total = nextProducts.reduce(
          (sum, p) => sum + (p.quantity || 0) * (parseFloat(p.unitPrice) || 0),
          0
        );
        return {
          ...item,
          products: nextProducts,
          totalAmount: total > 0 ? total.toFixed(2) : item.totalAmount,
          installments:
            total > 0
              ? generateInstallmentsByBase(
                  total,
                  currentDraft.orderInstallmentsCount,
                  currentDraft.orderDate,
                  currentDraft.orderBaseDays
                )
              : item.installments,
        };
      })
    );
  }

  function getAllocatedCount(invItem: ExtractedInvoiceItem): number {
    return currentDraft.draftItems.reduce((sum, co) => {
      const matched = co.products.filter(
        (p) =>
          p.productName.trim().toLowerCase() === invItem.productName.trim().toLowerCase() &&
          (invItem.productCode ? p.productCode.trim() === invItem.productCode.trim() : true)
      );
      return sum + matched.reduce((s, p) => s + (p.quantity || 0), 0);
    }, 0);
  }

  async function handleQuickCreateCustomer() {
    if (!qcName.trim() || !qcPhone.trim()) return;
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

    if (currentDraft.draftItems.length === 0) {
      setFormError('Adicione pelo menos uma cliente.');
      return;
    }

    const combinedNotes = [
      currentDraft.cycleName.trim() ? `Ciclo: ${currentDraft.cycleName.trim()}` : '',
      currentDraft.notes.trim(),
    ]
      .filter(Boolean)
      .join(' • ');

    setSaving(true);
    try {
      await createOrder({
        brandGroupId: Number(currentDraft.brandGroupId),
        orderNumber: currentDraft.orderNumber.trim(),
        totalInvoiceAmount: parseFloat(currentDraft.totalInvoiceAmount) || 0,
        orderDate: currentDraft.orderDate,
        notes: combinedNotes || undefined,
        customerOrders: currentDraft.draftItems.map((item) => {
          const validProducts = item.products
            .filter((p) => p.productName.trim() !== '' && (parseFloat(p.unitPrice) || 0) > 0)
            .map((p) => ({
              productCode: p.productCode.trim() || undefined,
              productName: p.productName.trim(),
              quantity: Math.max(1, p.quantity || 1),
              unitPrice: parseFloat(p.unitPrice),
            }));
          return {
            customerId: Number(item.customerId),
            totalAmount: parseFloat(item.totalAmount) || 0,
            installmentsCount: currentDraft.orderInstallmentsCount,
            firstDueDate: addDaysIso(currentDraft.orderDate, currentDraft.orderBaseDays),
            items: validProducts.length > 0 ? validProducts : undefined,
            installments: item.installments.length > 0 ? item.installments : undefined,
          };
        }),
      });
      clearOrderDraft();
      navigate('/admin/pedidos');
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Erro ao salvar pedido.');
    } finally {
      setSaving(false);
    }
  }

  const brandName = brands.find((b) => String(b.id) === currentDraft.brandGroupId)?.name || 'Marca';
  const totalAssignedToCustomers = currentDraft.draftItems.reduce(
    (sum, d) => sum + (parseFloat(d.totalAmount) || 0),
    0
  );

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/pedidos/novo')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
            title="Voltar para o Passo 1"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Novo Pedido — Passo 2 de 2
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Atribua os produtos aos clientes cadastrados e confira as parcelas
            </p>
          </div>
        </div>
      </div>

      {/* Resumo do Passo 1 */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="space-y-1">
          <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
            {brandName} • {currentDraft.cycleName} • Pedido #{currentDraft.orderNumber}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Data: {formatDate(currentDraft.orderDate)} • Parcelamento:{' '}
            <strong>
              {currentDraft.orderInstallmentsCount}x (base {currentDraft.orderBaseDays} dias)
            </strong>{' '}
            • Boleto (Revendedora): {formatCurrency(parseFloat(currentDraft.totalInvoiceAmount) || 0)}
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/admin/pedidos/novo')}
          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Editar Nota / Dados
        </button>
      </div>

      {/* Resumo dos produtos da nota */}
      {currentDraft.invoiceItems.length > 0 && (
        <div className="p-4 rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2">
          <p className="text-xs font-semibold text-blue-900 dark:text-blue-200">
            Produtos da Nota ({currentDraft.invoiceItems.length}) — clique nos produtos dentro de cada cliente abaixo para atribuir:
          </p>
          <div className="max-h-36 overflow-y-auto space-y-1 text-xs">
            {currentDraft.invoiceItems.map((inv, invIdx) => {
              const allocated = getAllocatedCount(inv);
              const remaining = inv.quantity - allocated;
              return (
                <div
                  key={invIdx}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-blue-100 dark:border-blue-900/60"
                >
                  <span className="truncate text-slate-800 dark:text-slate-200">
                    {inv.productCode ? `[${inv.productCode}] ` : ''}
                    {inv.productName}
                    {(inv.resellerUnitPrice ?? inv.unitPrice ?? 0) > 0
                      ? ` • Nota: ${formatCurrency(inv.resellerUnitPrice ?? inv.unitPrice ?? 0)}`
                      : ''}
                    {inv.clientUnitPrice && inv.clientUnitPrice > 0
                      ? ` • Cliente: ${formatCurrency(inv.clientUnitPrice)}`
                      : ''}
                  </span>
                  <span
                    className={`shrink-0 font-medium ${
                      remaining === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : remaining < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {allocated}/{inv.quantity} alocado(s)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleCreateOrder} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-base text-slate-900 dark:text-slate-100">
            Clientes do Pedido ({currentDraft.draftItems.length})
          </h3>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setQuickCustOpen(!quickCustOpen)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Cadastrar Cliente Rápido</span>
            </button>
            <button
              type="button"
              onClick={addDraftCustomer}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar Cliente</span>
            </button>
          </div>
        </div>

        {quickCustOpen && (
          <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <p className="text-xs font-semibold">Cadastro Rápido de Cliente</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Nome completo *"
                value={qcName}
                onChange={(e) => setQcName(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
              <input
                type="text"
                placeholder="Celular com DDD *"
                value={qcPhone}
                onChange={(e) => setQcPhone(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
              <input
                type="text"
                placeholder="CPF (opcional)"
                value={qcCpf}
                onChange={(e) => setQcCpf(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setQuickCustOpen(false)}
                className="px-3 py-1.5 text-xs text-slate-500"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleQuickCreateCustomer}
                className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-medium"
              >
                Salvar Cliente
              </button>
            </div>
          </div>
        )}

        {loading ? (
          <p className="text-sm text-slate-500">Carregando clientes...</p>
        ) : (
          <div className="space-y-4">
            {currentDraft.draftItems.map((item, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4 shadow-sm"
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
                    <label className="block text-xs font-medium mb-1">Total da Cliente (R$) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={item.totalAmount}
                      onChange={(e) => updateDraftItem(idx, { totalAmount: e.target.value }, true)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm font-semibold"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pb-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {currentDraft.orderInstallmentsCount}x (base {currentDraft.orderBaseDays}d)
                    </span>
                    {currentDraft.draftItems.length > 1 && (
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

                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Produtos da Cliente
                    </span>
                    <button
                      type="button"
                      onClick={() => addDraftProduct(idx)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Produto Manual</span>
                    </button>
                  </div>

                  {currentDraft.invoiceItems.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pb-1">
                      {currentDraft.invoiceItems.map((inv, invIdx) => {
                        const remaining = inv.quantity - getAllocatedCount(inv);
                        return (
                          <button
                            key={invIdx}
                            type="button"
                            onClick={() => assignInvoiceItemToCustomer(idx, inv)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-[11px] hover:bg-blue-100 dark:hover:bg-blue-900/50"
                            title="Adicionar produto da nota para esta cliente"
                          >
                            <Plus className="w-3 h-3" />
                            <span className="truncate max-w-[230px]">
                              {inv.productName}
                              {inv.clientUnitPrice && inv.clientUnitPrice > 0
                                ? ` — ${formatCurrency(inv.clientUnitPrice)}`
                                : ''}{' '}
                              ({remaining} rest.)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {item.products.map((prod, pIdx) => {
                    const subtotal = (prod.quantity || 0) * (parseFloat(prod.unitPrice) || 0);
                    return (
                      <div key={pIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          placeholder="Código"
                          value={prod.productCode}
                          onChange={(e) =>
                            updateDraftProduct(idx, pIdx, { productCode: e.target.value })
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <input
                          type="text"
                          placeholder="Nome do produto"
                          value={prod.productName}
                          onChange={(e) =>
                            updateDraftProduct(idx, pIdx, { productName: e.target.value })
                          }
                          className="sm:col-span-4 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Qtd"
                          value={prod.quantity}
                          onChange={(e) =>
                            updateDraftProduct(idx, pIdx, {
                              quantity: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          placeholder="Valor Cliente"
                          value={prod.unitPrice}
                          onChange={(e) =>
                            updateDraftProduct(idx, pIdx, { unitPrice: e.target.value })
                          }
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                        />
                        <div className="sm:col-span-2 flex items-center justify-between gap-1 text-xs">
                          <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                            {subtotal > 0 ? formatCurrency(subtotal) : '—'}
                          </span>
                          {item.products.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeDraftProduct(idx, pIdx)}
                              className="p-1 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                              title="Remover produto"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {item.installments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    {item.installments.map((inst, instIdx) => (
                      <div
                        key={inst.installmentNumber}
                        className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5"
                      >
                        <span className="font-semibold">
                          Parcela {inst.installmentNumber}/{currentDraft.orderInstallmentsCount}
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
                            className="w-20 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                          <input
                            type="date"
                            value={inst.dueDate}
                            onChange={(e) =>
                              updateDraftInstallment(idx, instIdx, 'dueDate', e.target.value)
                            }
                            className="flex-1 min-w-0 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="font-medium text-emerald-900 dark:text-emerald-200">
            Total atribuído às clientes:{' '}
            <strong>{formatCurrency(totalAssignedToCustomers)}</strong>
          </span>
          <span className="text-xs text-emerald-800 dark:text-emerald-300">
            Boleto (Revendedora): {formatCurrency(parseFloat(currentDraft.totalInvoiceAmount) || 0)}
          </span>
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
            {formError}
          </div>
        )}

        <div className="flex justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/admin/pedidos/novo')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium bg-white dark:bg-slate-900"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para Passo 1</span>
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
          >
            <Check className="w-4 h-4" />
            <span>{saving ? 'Salvando...' : 'Salvar Pedido'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
