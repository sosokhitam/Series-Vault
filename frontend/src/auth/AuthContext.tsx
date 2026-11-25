import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { apiFetch, clearCsrfToken, setCsrfToken } from '../lib/api';
import type { AuthResponse, User } from '../types';

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    function handleUnauthorized() {
      clearCsrfToken();
      setUser(null);
    }

    window.addEventListener('sv:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('sv:unauthorized', handleUnauthorized);
  }, []);

  useEffect(() => {
    let active = true;

    apiFetch<AuthResponse>('/me')
      .then((data) => {
        if (!active) return;
        setUser(data.user);
        setCsrfToken(data.csrfToken);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(username: string, password: string) {
    const data = await apiFetch<AuthResponse>('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    setCsrfToken(data.csrfToken);
    setUser(data.user);
    return data.user;
  }

  async function register(username: string, password: string) {
    await apiFetch('/register', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });

    return login(username, password);
  }

  async function logout() {
    try {
      await apiFetch('/logout', { method: 'POST' });
    } finally {
      clearCsrfToken();
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider');
  }

  return context;
}
