import { useCallback, useEffect, useMemo, useState } from 'react';
import authService from '../services/authService';
import { STORAGE_KEYS } from '../utils/constants';
import { AuthContext } from './authContextInstance';

function readStoredUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.USER);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * Provides authentication state, session persistence, and login/logout actions.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(STORAGE_KEYS.TOKEN));
  const [user, setUser] = useState(() => readStoredUser());
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(STORAGE_KEYS.TOKEN)));

  const persistSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem(STORAGE_KEYS.TOKEN, nextToken);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('campusconnect:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('campusconnect:unauthorized', handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    let isMounted = true;

    async function syncSession() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await authService.getMe();
        if (isMounted && response?.user) {
          localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(response.user));
          setUser(response.user);
        }
      } catch (err) {
        if (isMounted && err?.status === 401) {
          clearSession();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    syncSession();
    return () => {
      isMounted = false;
    };
  }, [token, clearSession]);

  const register = useCallback(
    async (payload) => {
      const response = await authService.register(payload);
      if (response?.token && response?.user) {
        persistSession(response.token, response.user);
      }
      return response;
    },
    [persistSession]
  );

  const login = useCallback(
    async (payload) => {
      const response = await authService.login(payload);
      if (response?.token && response?.user) {
        persistSession(response.token, response.user);
      }
      return response;
    },
    [persistSession]
  );

  const institutionalLogin = useCallback(
    async (payload) => {
      const response = await authService.institutionalLogin(payload);
      if (response?.token && response?.user) {
        persistSession(response.token, response.user);
      }
      return response;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    try {
      if (token) {
        await authService.logout();
      }
    } catch {
      // Clear local session regardless of server acknowledgement failure
    } finally {
      clearSession();
    }
  }, [token, clearSession]);

  const updateUser = useCallback((updatedFields) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...updatedFields };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(merged));
      return merged;
    });
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && user),
      register,
      login,
      institutionalLogin,
      logout,
      updateUser,
    }),
    [user, token, loading, register, login, institutionalLogin, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
