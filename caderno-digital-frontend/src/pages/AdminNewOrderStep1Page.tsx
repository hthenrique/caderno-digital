import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Sparkles, Upload, X } from 'lucide-react';
import { extractInvoiceFromImage, getBrands, getProducts } from '../api/adminApi';
import { BrandGroup, ExtractedInvoiceItem } from '../types';
import { formatDate } from '../utils/formatters';
import {
  addDaysIso,
  clearOrderDraft,
  createEmptyOrderDraft,
  generateInstallmentsByBase,
  loadOrderDraft,
  OrderWizardDraft,
  saveOrderDraft,
} from '../utils/orderDraft';

export function AdminNewOrderStep1Page() {
  const navigate = useNavigate();
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(true);

  const [draft, setDraft] = useState<OrderWizardDraft>(() => loadOrderDraft() || createEmptyOrderDraft());
  const [extractingInvoice, setExtractingInvoice] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getBrands(true)
      .then((data) => {
        if (!active) return;
        setBrands(data);
        setDraft((prev) => {
          if (prev.brandGroupId || data.length === 0) return prev;
          const next = { ...prev, brandGroupId: String(data[0].id) };
          saveOrderDraft(next);
          return next;
        });
      })
      .finally(() => {
        if (active) setLoadingBrands(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateDraft(patch: Partial<OrderWizardDraft>) {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      saveOrderDraft(next);
      return next;
    });
  }

  async function handleExtractInvoice(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setExtractError(null);
    setExtractingInvoice(true);
    let totalFound = 0;

    try {
      let catalogByCode = new Map<string, number>();
      try {
        const catalog = await getProducts();
        for (const p of catalog) {
          if (p.productCode && p.saleUnitPrice != null && p.saleUnitPrice > 0) {
            catalogByCode.set(p.productCode.trim(), p.saleUnitPrice);
          }
        }
      } catch {
        // Ignore catalog lookup failure; manual input still works
      }

      for (const file of files) {
        const extracted = await extractInvoiceFromImage(file);
        const newItems = (extracted.items || []).map((item) => {
          const resellerPrice = item.resellerUnitPrice ?? item.unitPrice ?? 0;
          const savedSalePrice = item.productCode
            ? catalogByCode.get(item.productCode.trim())
            : undefined;
          return {
            ...item,
            unitPrice: resellerPrice,
            resellerUnitPrice: resellerPrice,
            clientUnitPrice: savedSalePrice ?? (item.unitPrice && item.resellerUnitPrice ? item.unitPrice : undefined),
          };
        });
        totalFound += newItems.length;

        setDraft((prev) => {
          const next: OrderWizardDraft = {
            ...prev,
            orderNumber: prev.orderNumber.trim() ? prev.orderNumber : extracted.orderNumber || prev.orderNumber,
            totalInvoiceAmount: prev.totalInvoiceAmount.trim()
              ? prev.totalInvoiceAmount
              : extracted.totalInvoiceAmount
                ? String(extracted.totalInvoiceAmount)
                : prev.totalInvoiceAmount,
            orderDate: extracted.orderDate || prev.orderDate,
            invoiceItems: newItems.length > 0 ? [...prev.invoiceItems, ...newItems] : prev.invoiceItems,
          };
          saveOrderDraft(next);
          return next;
        });
      }

      if (totalFound === 0) {
        setExtractError('Nenhum produto foi identificado nessa foto. Tente tirar outra ou adicionar manualmente.');
      }
    } catch (err: any) {
      setExtractError(err?.response?.data?.message || 'Erro ao ler a nota fiscal.');
    } finally {
      setExtractingInvoice(false);
    }
  }

  function updateInvoiceItem(index: number, patch: Partial<ExtractedInvoiceItem>) {
    updateDraft({
      invoiceItems: draft.invoiceItems.map((item, idx) => (idx === index ? { ...item, ...patch } : item)),
    });
  }

  function removeInvoiceItem(indexToRemove: number) {
    updateDraft({
      invoiceItems: draft.invoiceItems.filter((_, idx) => idx !== indexToRemove),
    });
  }

  function addManualInvoiceItem() {
    updateDraft({
      invoiceItems: [
        ...draft.invoiceItems,
        { productCode: '', productName: '', quantity: 1, unitPrice: 0 },
      ],
    });
  }

  function handleCancel() {
    clearOrderDraft();
    navigate('/admin/pedidos');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!draft.brandGroupId) {
      setFormError('Selecione uma Marca / Grupo.');
      return;
    }
    if (!draft.cycleName.trim()) {
      setFormError('Informe o Nome / Número do Ciclo.');
      return;
    }
    if (!draft.orderNumber.trim()) {
      setFormError('Informe o Número do Pedido.');
      return;
    }
    if (!draft.orderDate) {
      setFormError('Informe a Data do Pedido.');
      return;
    }
    if (!draft.totalInvoiceAmount || parseFloat(draft.totalInvoiceAmount) < 0) {
      setFormError('Informe o Valor do Boleto (Revendedora).');
      return;
    }

    const firstDue = addDaysIso(draft.orderDate, draft.orderBaseDays);
    const syncedDraftItems = draft.draftItems.map((item) => {
      const total = parseFloat(item.totalAmount) || 0;
      return {
        ...item,
        installmentsCount: draft.orderInstallmentsCount,
        firstDueDate: firstDue,
        installments:
          total > 0
            ? generateInstallmentsByBase(total, draft.orderInstallmentsCount, draft.orderDate, draft.orderBaseDays)
            : [],
      };
    });

    const nextDraft: OrderWizardDraft = {
      ...draft,
      draftItems: syncedDraftItems,
    };
    saveOrderDraft(nextDraft);
    navigate('/admin/pedidos/novo/clientes');
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/pedidos')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800"
            title="Voltar para Pedidos"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Novo Pedido — Passo 1 de 2
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Importe a nota fiscal, informe o ciclo, a data e o parcelamento do pedido
            </p>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-6 shadow-sm"
      >
        {/* 1. Importação da Nota Fiscal */}
        <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
              <span className="text-sm font-semibold text-blue-900 dark:text-blue-200">
                1. Ler Nota Fiscal com IA (Foto ou PDF)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={addManualInvoiceItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-blue-300 dark:border-blue-700 bg-white/80 dark:bg-slate-900/70 text-blue-800 dark:text-blue-200 text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Item Manual</span>
              </button>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {extractingInvoice
                    ? 'Lendo nota...'
                    : draft.invoiceItems.length > 0
                      ? 'Adicionar Foto / PDF'
                      : 'Enviar Foto / PDF'}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  disabled={extractingInvoice}
                  onChange={handleExtractInvoice}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {extractError && (
            <p className="text-xs text-rose-700 dark:text-rose-300">{extractError}</p>
          )}

          {draft.invoiceItems.length > 0 && (
            <div className="pt-2 border-t border-blue-200/70 dark:border-blue-800/60 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-blue-900 dark:text-blue-200">
                    Produtos importados ({draft.invoiceItems.length}) — valor da nota (revendedora) separado do valor do cliente:
                  </p>
                  <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80">
                    O campo Valor Cliente inicia vazio para você adicionar manualmente (aqui ou no próximo passo).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => updateDraft({ invoiceItems: [] })}
                  className="text-xs text-blue-700 dark:text-blue-300 hover:underline"
                >
                  Limpar lista
                </button>
              </div>

              <div className="hidden sm:grid sm:grid-cols-12 gap-1.5 px-2 text-[11px] font-medium text-blue-900/70 dark:text-blue-300/70">
                <span className="col-span-2">Código</span>
                <span className="col-span-4">Produto</span>
                <span className="col-span-1">Qtd</span>
                <span className="col-span-2">Valor Revend.</span>
                <span className="col-span-2">Valor Cliente</span>
                <span className="col-span-1" />
              </div>

              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {draft.invoiceItems.map((inv, invIdx) => (
                  <div
                    key={invIdx}
                    className="grid grid-cols-12 gap-1.5 items-center p-2 rounded-lg bg-white/90 dark:bg-slate-900/80 border border-blue-100 dark:border-blue-900/60 text-xs"
                  >
                    <input
                      type="text"
                      placeholder="Código"
                      value={inv.productCode || ''}
                      onChange={(e) => updateInvoiceItem(invIdx, { productCode: e.target.value })}
                      className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="text"
                      placeholder="Nome do produto"
                      value={inv.productName}
                      onChange={(e) => updateInvoiceItem(invIdx, { productName: e.target.value })}
                      className="col-span-8 sm:col-span-4 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      min="1"
                      placeholder="Qtd"
                      value={inv.quantity}
                      onChange={(e) =>
                        updateInvoiceItem(invIdx, {
                          quantity: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="col-span-3 sm:col-span-1 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Revend."
                      title="Valor na nota (Revendedora)"
                      value={inv.unitPrice != null && inv.unitPrice > 0 ? inv.unitPrice : ''}
                      onChange={(e) =>
                        updateInvoiceItem(invIdx, {
                          unitPrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300"
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Cliente"
                      title="Valor repassado ao cliente"
                      value={inv.clientUnitPrice && inv.clientUnitPrice > 0 ? inv.clientUnitPrice : ''}
                      onChange={(e) =>
                        updateInvoiceItem(invIdx, {
                          clientUnitPrice: parseFloat(e.target.value) || undefined,
                        })
                      }
                      className="col-span-4 sm:col-span-2 px-2 py-1.5 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-950"
                    />
                    <div className="col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeInvoiceItem(invIdx)}
                        title="Remover item"
                        className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Dados do Pedido e Ciclo */}
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            2. Dados do Pedido & Ciclo
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Marca / Grupo *</label>
              <select
                required
                disabled={loadingBrands}
                value={draft.brandGroupId}
                onChange={(e) => updateDraft({ brandGroupId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="">{loadingBrands ? 'Carregando...' : 'Selecione...'}</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Nome / Número do Ciclo *</label>
              <input
                type="text"
                required
                value={draft.cycleName}
                onChange={(e) => updateDraft({ cycleName: e.target.value })}
                placeholder="Ex: Ciclo 15/2026"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Número do Pedido *</label>
              <input
                type="text"
                required
                value={draft.orderNumber}
                onChange={(e) => updateDraft({ orderNumber: e.target.value })}
                placeholder="Ex: 123456"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Data do Pedido *</label>
              <input
                type="date"
                required
                value={draft.orderDate}
                onChange={(e) => updateDraft({ orderDate: e.target.value })}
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
                value={draft.totalInvoiceAmount}
                onChange={(e) => updateDraft({ totalInvoiceAmount: e.target.value })}
                placeholder="0,00"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Observações (opcional)</label>
              <input
                type="text"
                value={draft.notes}
                onChange={(e) => updateDraft({ notes: e.target.value })}
                placeholder="Anotações adicionais"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
          </div>
        </div>

        {/* 3. Parcelamento do Pedido */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              3. Parcelamento do Pedido (vale para todos os clientes)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Escolha em quantas vezes o pedido foi feito e a base de dias para os vencimentos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Quantidade de Parcelas *</label>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 4].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => updateDraft({ orderInstallmentsCount: n })}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      draft.orderInstallmentsCount === n
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {n}x
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Base de Vencimento *</label>
              <select
                value={draft.orderBaseDays}
                onChange={(e) => updateDraft({ orderBaseDays: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
              >
                <option value={27}>Base 27 dias (27 / 54 / 81 / 108 dias)</option>
                <option value={30}>Base 30 dias (30 / 60 / 90 / 120 dias)</option>
                <option value={21}>Base 21 dias (21 / 42 / 63 dias)</option>
              </select>
            </div>
          </div>

          {draft.orderDate && (
            <div className="flex flex-wrap gap-2 pt-1">
              {Array.from({ length: draft.orderInstallmentsCount }, (_, i) => {
                const days = draft.orderBaseDays * (i + 1);
                const due = addDaysIso(draft.orderDate, days);
                return (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300"
                  >
                    <strong>{i + 1}ª parcela:</strong> {formatDate(due)} ({days} dias)
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {formError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
            {formError}
          </div>
        )}

        <div className="flex justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={handleCancel}
            className="px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
          >
            <span>Próximo: Atribuir aos Clientes</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
