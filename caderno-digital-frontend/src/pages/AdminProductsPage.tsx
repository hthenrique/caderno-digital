import { FormEvent, useEffect, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { createProduct, deleteProduct, getProducts, updateProduct } from '../api/adminApi';
import { Product } from '../types';
import { formatCurrency } from '../utils/formatters';

export function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [onlyMissingPrice, setOnlyMissingPrice] = useState(false);

  // Inline quick-edit values for saleUnitPrice keyed by product ID
  const [inlinePrices, setInlinePrices] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  // Create / Full Edit Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [productCode, setProductCode] = useState('');
  const [productName, setProductName] = useState('');
  const [resellerUnitPrice, setResellerUnitPrice] = useState('');
  const [saleUnitPrice, setSaleUnitPrice] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [savingModal, setSavingModal] = useState(false);

  async function loadProducts() {
    setLoading(true);
    setError(null);
    try {
      const data = await getProducts();
      setProducts(data);
      const map: Record<number, string> = {};
      for (const p of data) {
        map[p.id] = p.saleUnitPrice != null && p.saleUnitPrice > 0 ? String(p.saleUnitPrice) : '';
      }
      setInlinePrices(map);
    } catch {
      setError('Erro ao carregar produtos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProducts();
  }, []);

  async function handleSaveInlinePrice(product: Product) {
    const raw = inlinePrices[product.id] ?? '';
    const parsed = raw.trim() === '' ? null : parseFloat(raw);
    if (parsed !== null && (Number.isNaN(parsed) || parsed < 0)) {
      alert('Informe um valor válido.');
      return;
    }

    setSavingId(product.id);
    try {
      const updated = await updateProduct(product.id, {
        productCode: product.productCode,
        productName: product.productName,
        resellerUnitPrice: product.resellerUnitPrice,
        saleUnitPrice: parsed,
      });
      setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      setSavedId(product.id);
      setTimeout(() => setSavedId((curr) => (curr === product.id ? null : curr)), 1500);
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Erro ao salvar valor do cliente.');
    } finally {
      setSavingId(null);
    }
  }

  function openCreate() {
    setEditing(null);
    setProductCode('');
    setProductName('');
    setResellerUnitPrice('');
    setSaleUnitPrice('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(p: Product) {
    setEditing(p);
    setProductCode(p.productCode);
    setProductName(p.productName);
    setResellerUnitPrice(p.resellerUnitPrice != null ? String(p.resellerUnitPrice) : '');
    setSaleUnitPrice(p.saleUnitPrice != null ? String(p.saleUnitPrice) : '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmitModal(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSavingModal(true);

    const payload = {
      productCode: productCode.trim(),
      productName: productName.trim(),
      resellerUnitPrice: resellerUnitPrice.trim() ? parseFloat(resellerUnitPrice) : null,
      saleUnitPrice: saleUnitPrice.trim() ? parseFloat(saleUnitPrice) : null,
    };

    try {
      if (editing) {
        await updateProduct(editing.id, payload);
      } else {
        await createProduct(payload);
      }
      setModalOpen(false);
      await loadProducts();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Erro ao salvar produto.');
    } finally {
      setSavingModal(false);
    }
  }

  async function handleDelete(p: Product) {
    if (!window.confirm(`Excluir o produto "${p.productName}" (${p.productCode})?`)) return;
    try {
      await deleteProduct(p.id);
      await loadProducts();
    } catch {
      alert('Erro ao excluir produto.');
    }
  }

  const filtered = products.filter((p) => {
    if (onlyMissingPrice && p.saleUnitPrice != null && p.saleUnitPrice > 0) {
      return false;
    }
    if (!search.trim()) return true;
    const q = search.trim().toLowerCase();
    return (
      p.productName.toLowerCase().includes(q) ||
      p.productCode.toLowerCase().includes(q)
    );
  });

  const missingCount = products.filter((p) => !p.saleUnitPrice || p.saleUnitPrice <= 0).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Produtos</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Edite o valor repassado ao cliente para os produtos importados das notas fiscais
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Produto</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por código ou nome do produto..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          />
        </div>
        <label className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium cursor-pointer select-none">
          <input
            type="checkbox"
            checked={onlyMissingPrice}
            onChange={(e) => setOnlyMissingPrice(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Sem Valor Cliente ({missingCount})</span>
        </label>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando produtos...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          {products.length === 0
            ? 'Nenhum produto cadastrado ainda. Ao ler uma nota fiscal, os produtos aparecem aqui automaticamente.'
            : 'Nenhum produto encontrado para o filtro atual.'}
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Produto</th>
                  <th className="px-4 py-3">Valor Revend.</th>
                  <th className="px-4 py-3">Valor Cliente (R$)</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((p) => {
                  const missingClientPrice = !p.saleUnitPrice || p.saleUnitPrice <= 0;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {p.productCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {p.productName}
                        </div>
                        {missingClientPrice && (
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-semibold">
                            Sem valor cliente
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {p.resellerUnitPrice != null ? formatCurrency(p.resellerUnitPrice) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0,00"
                            value={inlinePrices[p.id] ?? ''}
                            onChange={(e) =>
                              setInlinePrices((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveInlinePrice(p);
                              }
                            }}
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-950 text-sm"
                          />
                          <button
                            type="button"
                            disabled={savingId === p.id}
                            onClick={() => handleSaveInlinePrice(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-medium"
                            title="Salvar Valor Cliente"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>
                              {savingId === p.id
                                ? '...'
                                : savedId === p.id
                                  ? 'Salvo'
                                  : 'Salvar'}
                            </span>
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                            title="Editar produto"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(p)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                            title="Excluir produto"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Criar / Editar Produto */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editing ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1">Código do Produto *</label>
                <input
                  type="text"
                  required
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="Ex: 215522"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium mb-1">Nome do Produto *</label>
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="Nome do produto"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium mb-1">Valor Revendedora (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={resellerUnitPrice}
                    onChange={(e) => setResellerUnitPrice(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1">Valor Cliente (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={saleUnitPrice}
                    onChange={(e) => setSaleUnitPrice(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-3 py-2 rounded-xl border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingModal}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {savingModal ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
