import React, { createContext, useContext, useState } from 'react';
import { loginAdmin, setupAdmin as setupAdminRequest } from '../api/adminApi';

interface AuthContextValue {
  token: string | null;
  email: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  setupAdmin: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('admin_token'));
  const [email, setEmail] = useState<string | null>(() => localStorage.getItem('admin_email'));

  function saveSession(nextToken: string, nextEmail: string) {
    localStorage.setItem('admin_token', nextToken);
    localStorage.setItem('admin_email', nextEmail);
    setToken(nextToken);
    setEmail(nextEmail);
  }

  async function login(userEmail: string, password: string) {
    const response = await loginAdmin(userEmail, password);
    saveSession(response.token, response.email);
  }

  async function setupAdmin(userEmail: string, password: string) {
    const response = await setupAdminRequest(userEmail, password);
    saveSession(response.token, response.email);
  }

  function logout() {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_email');
    setToken(null);
    setEmail(null);
  }

  return (
    <AuthContext.Provider value={{ token, email, isAuthenticated: Boolean(token), login, setupAdmin, logout }}>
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
