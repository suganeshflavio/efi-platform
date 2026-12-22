import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, clearToken, getToken, setToken } from '../lib/api';

export interface StaffUser {
  id: number;
  name: string;
  email: string;
  role: 'SUPER_ADMIN' | 'EDITOR' | 'CHAPTER_LEAD' | 'VOLUNTEER';
  chapter: string;
  wallet_address: string | null;
}

interface AuthCtx {
  user: StaffUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StaffUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get<StaffUser>('/auth/me')
      .then((u) => {
        if (u.role === 'VOLUNTEER') {
          clearToken();
          setUser(null);
        } else {
          setUser(u);
        }
      })
      .catch(() => {
        clearToken();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<{ token: string; user: StaffUser }>('/auth/login', { email, password });
    if (res.user.role === 'VOLUNTEER') {
      throw new Error('Staff role required to access EFI Command Center.');
    }
    setToken(res.token);
    setUser(res.user);
  };

  const logout = () => {
    clearToken();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(AuthContext);
  if (!c) throw new Error('useAuth must be inside AuthProvider');
  return c;
}
