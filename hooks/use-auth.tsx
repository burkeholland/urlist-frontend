'use client';

import { useState, useEffect, useContext, createContext, useCallback, type ReactNode } from 'react';
import { apiFetch, getApiUrl, setAuthToken, clearAuthToken } from '@/lib/api';

export interface SessionUser {
  uid: string;
  username: string;
  name: string;
  avatar: string;
}

interface AuthContextType {
  user: SessionUser | null;
  loading: boolean;
  signIn: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: exchange OAuth code if present, then fetch current user
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    async function init() {
      // Check for one-time exchange code from OAuth redirect
      const params = new URLSearchParams(window.location.search);
      const code = params.get('code');
      if (code) {
        // Strip code from URL immediately
        const url = new URL(window.location.href);
        url.searchParams.delete('code');
        window.history.replaceState({}, '', url.pathname + url.search);

        try {
          const res = await apiFetch('/api/auth/exchange', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code }),
            signal: controller.signal,
          });
          if (res.ok) {
            const data = await res.json();
            if (data.token) setAuthToken(data.token);
          }
        } catch {
          // Exchange failed — continue without auth
        }
      }

      // Fetch current user
      try {
        const res = await apiFetch('/api/auth/me', { signal: controller.signal });
        if (res.ok) {
          const data = await res.json();
          setUser(data.user || null);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        clearTimeout(timeout);
        setLoading(false);
      }
    }

    void init();

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  const signIn = useCallback(() => {
    window.location.href = getApiUrl('/api/auth/login');
  }, []);

  const signOut = useCallback(async () => {
    clearAuthToken();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
