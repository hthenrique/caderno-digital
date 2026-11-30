import { FormEvent, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Check, X } from 'lucide-react';
import { createBrand, deleteBrand, getBrands, updateBrand } from '../api/adminApi';
import { BrandGroup } from '../types';

export function AdminSettingsPage() {
  const [brands, setBrands] = useState<BrandGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  async function loadBrands() {
    setLoading(true);
    try {
      const data = await getBrands(false);
      setBrands(data);
    } catch {
      setError('Erro ao carregar marcas.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBrands();
  }, []);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setError(null);
    setSaving(true);
    try {
      await createBrand({ name: newName.trim(), active: true });
      setNewName('');
      await loadBrands();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao adicionar marca.');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(brand: BrandGroup) {
    setError(null);
    try {
      await updateBrand(brand.id, { name: brand.name, active: !brand.active });
      await loadBrands();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao atualizar marca.');
    }
  }

  async function handleSaveEdit(brand: BrandGroup) {
    if (!editingName.trim()) return;
    setError(null);
    try {
      await updateBrand(brand.id, { name: editingName.trim(), active: brand.active });
      setEditingId(null);
      await loadBrands();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao renomear marca.');
    }
  }

  async function handleDelete(brand: BrandGroup) {
    if (!window.confirm(`Deseja excluir a marca "${brand.name}"?`)) return;
    setError(null);
    try {
      await deleteBrand(brand.id);
      await loadBrands();
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao excluir marca.');
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Configurações</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Gerencie as marcas e grupos de boletos disponíveis nos pedidos
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
        <h3 className="text-base font-semibold mb-3">Adicionar Nova Marca / Grupo</h3>
        <form onSubmit={handleCreate} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex: Jequiti, Mary Kay, Tupperware..."
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            <span>{saving ? 'Adicionando...' : 'Adicionar Marca'}</span>
          </button>
        </form>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
            {error}
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
            Marcas Cadastradas
          </h3>
        </div>

        {loading ? (
          <p className="p-5 text-sm text-slate-500">Carregando...</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {brands.map((brand) => (
              <div key={brand.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                <div className="flex-1">
                  {editingId === brand.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                      />
                      <button
                        onClick={() => handleSaveEdit(brand)}
                        className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                        title="Salvar"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Cancelar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <span className="font-medium text-sm text-slate-900 dark:text-slate-100">
                        {brand.name}
                      </span>
                      <span className="ml-2 text-xs text-slate-400">({brand.code})</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleActive(brand)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                      brand.active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                        : 'bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
                    }`}
                  >
                    {brand.active ? 'Ativa' : 'Inativa'}
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(brand.id);
                      setEditingName(brand.name);
                    }}
                    title="Renomear"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(brand)}
                    title="Excluir"
                    className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
