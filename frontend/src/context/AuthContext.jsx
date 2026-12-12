import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { AUTH_STORAGE_KEY, readStoredAuth } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => readStoredAuth());
  const queryClient = useQueryClient();

  const saveSession = useCallback((authOut) => {
    const next = { token: authOut.access_token, user: authOut.user };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
    setAuth(next);
  }, []);

  const logout = useCallback((expired = false) => {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
    queryClient.clear();
    if (expired) toast.error('Your session expired. Please sign in again.');
  }, [queryClient]);

  useEffect(() => {
    const onUnauth = () => logout(true);
    window.addEventListener('eventhive:unauthorized', onUnauth);
    return () => window.removeEventListener('eventhive:unauthorized', onUnauth);
  }, [logout]);

  return (
    <AuthContext.Provider value={{
      user: auth?.user || null,
      token: auth?.token || null,
      isAuthenticated: Boolean(auth?.token),
      isAdmin: auth?.user?.role === 'admin',
      saveSession,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
