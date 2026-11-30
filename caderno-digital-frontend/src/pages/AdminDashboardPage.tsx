import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, AlertTriangle, Users, Plus, Settings } from 'lucide-react';
import { getDashboardSummary } from '../api/adminApi';
import { DashboardSummary } from '../types';
import { formatCurrency } from '../utils/formatters';

export function AdminDashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDashboardSummary()
      .then(setSummary)
      .catch(() => setError('Erro ao carregar resumo financeiro.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-sm text-slate-500">Carregando painel...</p>;
  }

  if (error || !summary) {
    return (
      <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-sm">
        {error}
      </div>
    );
  }

  const cards = [
    {
      label: 'Total Recebido',
      value: formatCurrency(summary.totalReceived),
      icon: CheckCircle2,
      color: 'text-emerald-600 dark:text-emerald-400',
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      label: 'Total a Receber',
      value: formatCurrency(summary.totalToReceive),
      icon: Clock,
      color: 'text-amber-600 dark:text-amber-400',
      bg: 'bg-amber-50 dark:bg-amber-950/50',
    },
    {
      label: 'Parcelas Vencidas',
      value: `${summary.overdueInstallmentsCount} (${formatCurrency(summary.overdueAmount)})`,
      icon: AlertTriangle,
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-50 dark:bg-rose-950/50',
    },
    {
      label: 'Clientes com Pendência',
      value: String(summary.customersWithPendingCount),
      icon: Users,
      color: 'text-blue-600 dark:text-blue-400',
      bg: 'bg-blue-50 dark:bg-blue-950/50',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">Dashboard</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Resumo financeiro dos pedidos e parcelas
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/pedidos"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            <span>Novo Pedido</span>
          </Link>
          <Link
            to="/admin/clientes"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium"
          >
            <Users className="w-4 h-4" />
            <span>Clientes</span>
          </Link>
          <Link
            to="/admin/configuracoes"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium"
          >
            <Settings className="w-4 h-4" />
            <span>Marcas</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {card.label}
                </span>
                <div className={`p-2 rounded-xl ${card.bg}`}>
                  <Icon className={`w-4 h-4 ${card.color}`} />
                </div>
              </div>
              <p className="mt-3 text-xl font-bold text-slate-900 dark:text-slate-100">
                {card.value}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
