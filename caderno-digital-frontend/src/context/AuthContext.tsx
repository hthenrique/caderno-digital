import React, { createContext, useContext, useState } from 'react';
import { loginAdmin } from '../api/adminApi';

interface AuthContextValue {
  token: string | null;
  email: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('admin_token'));
  const [email, setEmail] = useState<string | null>(() => localStorage.getItem('admin_email'));

  async function login(userEmail: string, password: string) {
    const response = await loginAdmin(userEmail, password);
    localStorage.setItem('admin_token', response.token);
    localStorage.setItem('admin_email', response.email);
    setToken(response.token);
    setEmail(response.email);
  }

  function logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_email');
    setToken(null);
    setEmail(null);
  }

  return (
    <AuthContext.Provider value={{ token, email, isAuthenticated: Boolean(token), login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
