'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { api, User } from '@/lib/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  // Guard to prevent onAuthStateChange from re-fetching user
  // when login/register already set it
  const skipNextAuthEvent = useRef(false);

  const isAdmin = user?.roles?.includes('admin') ?? false;

  const fetchAndSetUser = useCallback(async (): Promise<User | null> => {
    try {
      const { user } = await api.getMe();
      setUser(user);
      return user;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  const checkAuth = useCallback(async () => {
    /** Старт: getSession → профиль без лишнего getUser; при сбое — getMe(). */
    const INIT_MS = 28_000;

    try {
      await Promise.race([
        (async () => {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          if (!session?.user?.id || !session.user.email) {
            setUser(null);
            return;
          }
          try {
            const user = await api.hydrateUserFromSession(session);
            setUser(user);
          } catch {
            await fetchAndSetUser();
          }
        })(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('Auth init timeout')), INIT_MS),
        ),
      ]);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [fetchAndSetUser]);

  useEffect(() => {
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_OUT' || !session) {
          setUser(null);
          return;
        }
        // Skip if login/register already handled this
        if (skipNextAuthEvent.current) {
          skipNextAuthEvent.current = false;
          return;
        }
        if (event === 'TOKEN_REFRESHED' && session?.user?.email) {
          try {
            const user = await api.hydrateUserFromSession(session);
            setUser(user);
          } catch {
            await fetchAndSetUser();
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [checkAuth, fetchAndSetUser]);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      skipNextAuthEvent.current = true;
      const result = await api.login(email, password);
      setUser(result.user);
    } catch (error) {
      skipNextAuthEvent.current = false;
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (email: string, password: string, name: string) => {
    setIsLoading(true);
    try {
      skipNextAuthEvent.current = true;
      const result = await api.register(email, password, name);
      setUser(result.user);
    } catch (error) {
      skipNextAuthEvent.current = false;
      setUser(null);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    try {
      await api.logout();
    } catch {
      // сессия в UI уже сброшена
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, isAdmin, login, register, logout, checkAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
