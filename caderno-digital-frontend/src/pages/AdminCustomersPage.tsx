import { FormEvent, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, BookUser } from 'lucide-react';
import { createCustomer, deleteCustomer, getCustomers, importCustomers, updateCustomer } from '../api/adminApi';
import { Customer, CustomerImportResponse } from '../types';
import { formatCpf, formatPhone } from '../utils/formatters';
import { isContactPickerSupported, pickPhoneContacts, PickedContact } from '../utils/contacts';

export function AdminCustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [cpf, setCpf] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<CustomerImportResponse | null>(null);
  const contactPickerAvailable = isContactPickerSupported();

  async function loadCustomers() {
    setLoading(true);
    try {
      const data = await getCustomers();
      setCustomers(data);
    } catch {
      setError('Erro ao carregar clientes.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  function openCreate() {
    setEditing(null);
    setFullName('');
    setPhone('');
    setCpf('');
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(c: Customer) {
    setEditing(c);
    setFullName(c.fullName);
    setPhone(c.phone);
    setCpf(c.cpf || '');
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload = { fullName, phone, cpf: cpf.trim() || undefined };
      if (editing) {
        await updateCustomer(editing.id, payload);
      } else {
        await createCustomer(payload);
      }
      setModalOpen(false);
      await loadCustomers();
    } catch (err: any) {
      setFormError(err?.response?.data?.message || 'Erro ao salvar cliente.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(c: Customer) {
    if (!window.confirm(`Deseja excluir a cliente "${c.fullName}"?`)) return;
    try {
      await deleteCustomer(c.id);
      await loadCustomers();
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Não foi possível excluir a cliente.');
    }
  }

  async function runBatchImport(contacts: PickedContact[]) {
    if (contacts.length === 0) return;
    setError(null);
    setImportResult(null);
    setImporting(true);
    try {
      const result = await importCustomers(contacts);
      setImportResult(result);
      if (result.created.length > 0) {
        await loadCustomers();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Erro ao importar contatos.');
    } finally {
      setImporting(false);
    }
  }

  async function handlePickContactsBatch() {
    try {
      const contacts = await pickPhoneContacts(true);
      await runBatchImport(contacts);
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Não foi possível acessar a agenda do celular.');
      }
    }
  }

  async function handlePickSingleContactToForm() {
    setFormError(null);
    try {
      const contacts = await pickPhoneContacts(false);
      if (contacts.length > 0) {
        if (contacts[0].fullName) setFullName(contacts[0].fullName);
        if (contacts[0].phone) setPhone(contacts[0].phone);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        setFormError(err?.message || 'Não foi possível acessar a agenda do celular.');
      }
    }
  }

  const filtered = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(search.toLowerCase()) ||
      c.phone.includes(search.replace(/\D/g, '')) ||
      (c.cpf && c.cpf.includes(search.replace(/\D/g, '')))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Clientes</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Gerencie o cadastro das suas clientes
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {contactPickerAvailable && (
            <button
              type="button"
              onClick={handlePickContactsBatch}
              disabled={importing}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium disabled:opacity-60"
            >
              <BookUser className="w-4 h-4" />
              <span>{importing ? 'Importando...' : 'Agenda do Celular'}</span>
            </button>
          )}
          <button
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Cliente</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, celular ou CPF..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
        />
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
          {error}
        </div>
      )}

      {importResult && (
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              Resultado da importação: {importResult.created.length} criada(s)
            </span>
            <button
              type="button"
              onClick={() => setImportResult(null)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {importResult.skippedDuplicates.length > 0 && (
            <div className="text-amber-700 dark:text-amber-300">
              <p className="font-medium">Ignorados (já cadastrados):</p>
              <ul className="list-disc list-inside text-xs mt-1 space-y-0.5">
                {importResult.skippedDuplicates.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}
          {importResult.errors.length > 0 && (
            <div className="text-rose-700 dark:text-rose-300">
              <p className="font-medium">Não importados:</p>
              <ul className="list-disc list-inside text-xs mt-1 space-y-0.5">
                {importResult.errors.map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-500">Carregando...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center text-sm text-slate-500">
          Nenhuma cliente encontrada.
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs uppercase text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-4 py-3">Nome Completo</th>
                  <th className="px-4 py-3">Celular</th>
                  <th className="px-4 py-3">CPF</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="px-4 py-3 font-medium text-slate-900 dark:text-slate-100">
                      {c.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatPhone(c.phone)}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                      {formatCpf(c.cpf)}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1">
                      <button
                        onClick={() => openEdit(c)}
                        title="Editar"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c)}
                        title="Excluir"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-6 border border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold">
                {editing ? 'Editar Cliente' : 'Nova Cliente'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!editing && contactPickerAvailable && (
                <button
                  type="button"
                  onClick={handlePickSingleContactToForm}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 text-sm font-medium hover:bg-blue-100/70 dark:hover:bg-blue-950/50"
                >
                  <BookUser className="w-4 h-4" />
                  <span>Selecionar contato da agenda</span>
                </button>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Nome Completo *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Maria da Silva"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Celular com DDD *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(11) 99999-9999"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">CPF (opcional)</label>
                <input
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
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
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-medium"
                >
                  {saving ? 'Salvando...' : 'Salvar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
