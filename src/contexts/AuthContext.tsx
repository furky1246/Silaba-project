import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import api, {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_UNAUTHORIZED_EVENT,
  AUTH_USER_STORAGE_KEY,
  clearStoredAuth,
  getStoredToken,
} from '../lib/api';
import type {
  AkunPemilik,
  ApiSuccessResponse,
  LoginPayload,
  LoginResponseData,
} from '../types/auth';

interface AuthContextValue {
  user: AkunPemilik | null;
  token: string | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function getStoredUser(): AkunPemilik | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AkunPemilik>;
    if (
      typeof parsed.id_akun === 'number' &&
      typeof parsed.username === 'string'
    ) {
      return { id_akun: parsed.id_akun, username: parsed.username };
    }
    return null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AkunPemilik | null>(() => getStoredUser());
  const [isVerifyingSession, setIsVerifyingSession] = useState<boolean>(() => {
    const existingToken = getStoredToken();
    const existingUser = getStoredUser();
    return Boolean(existingToken && !existingUser);
  });

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      setIsVerifyingSession(false);
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }

    let isActive = true;

    api
      .get<ApiSuccessResponse<AkunPemilik>>('/me')
      .then((response) => {
        if (!isActive) return;
        const akun = response.data.data;
        setUser(akun);
        try {
          localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(akun));
        } catch {
          // Abaikan jika storage penuh/diblokir.
        }
      })
      .catch(() => {
        // Error 401 ditangani terpusat oleh interceptor Axios.
        // Error jaringan mempertahankan sesi lokal sampai respons valid diterima.
      })
      .finally(() => {
        if (isActive) {
          setIsVerifyingSession(false);
        }
      });

    return () => {
      isActive = false;
    };
  }, [token]);

  const isInitializing = Boolean(token) && isVerifyingSession;

  const login = useCallback(async ({ username, password }: LoginPayload) => {
    const response = await api.post<ApiSuccessResponse<LoginResponseData>>(
      '/login',
      { username, password },
    );

    const { token: nextToken, akun } = response.data.data;

    try {
      localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, nextToken);
      localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(akun));
    } catch {
      // Tetap lanjutkan sesi di memori jika localStorage gagal.
    }

    setToken(nextToken);
    setUser(akun);
  }, []);

  const logout = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await api.post('/logout');
      }
    } catch {
      // Tetap hapus sesi lokal meski token sudah dicabut atau server offline.
    } finally {
      clearStoredAuth();
      setToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token),
      isInitializing,
      login,
      logout,
    }),
    [user, token, isInitializing, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return context;
}
