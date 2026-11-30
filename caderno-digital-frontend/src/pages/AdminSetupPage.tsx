import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, ArrowLeft } from 'lucide-react';
import { getAdminSetupStatus } from '../api/adminApi';
import { useAuth } from '../context/AuthContext';

export function AdminSetupPage() {
  const { setupAdmin } = useAuth();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [adminExists, setAdminExists] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function checkStatus() {
      try {
        const status = await getAdminSetupStatus();
        if (active) {
          setAdminExists(status.adminExists);
        }
      } catch {
        if (active) {
          setError('Não foi possível verificar o status de configuração.');
        }
      } finally {
        if (active) {
          setChecking(false);
        }
      }
    }
    checkStatus();
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.');
      return;
    }

    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }

    setLoading(true);
    try {
      await setupAdmin(email, password);
      navigate('/admin', { replace: true });
    } catch (err: any) {
      const message = err?.response?.data?.message || 'Não foi possível criar o administrador.';
      setError(message);
      if (err?.response?.status === 409) {
        setAdminExists(true);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
        {checking ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
            Verificando configuração inicial...
          </p>
        ) : adminExists ? (
          <div>
            <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400 mb-2">
              <ShieldAlert className="w-5 h-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">Configuração Bloqueada</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Administrador já cadastrado
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              O usuário administrador já foi criado. Por segurança, alterações de senha ou exclusão deste usuário só podem ser feitas diretamente no banco de dados.
            </p>

            <div className="mt-6">
              <Link
                to="/admin/login"
                className="block w-full text-center py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-medium transition-colors"
              >
                Ir para o Login
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2.5 text-blue-700 dark:text-blue-400 mb-2">
              <ShieldCheck className="w-5 h-5" />
              <span className="text-sm font-semibold uppercase tracking-wider">Configuração Inicial</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Criar Administrador
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Defina o e-mail e a senha do administrador. Após criado, alterações ou exclusões são feitas apenas no banco de dados.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  E-mail
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirmar Senha
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-sm text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-medium transition-colors"
              >
                {loading ? 'Criando...' : 'Criar Administrador'}
              </button>
            </form>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-blue-600 dark:text-slate-400"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para consulta pública</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
