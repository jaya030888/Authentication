import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

const TOKEN_KEY = 'auth_token';
const USER_KEY = 'auth_user';
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

/**
 * Decode the JWT payload without verifying signature (client-side expiry inspection).
 */
function decodeJwtPayload(token) {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(normalized);
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  });
  const [sessionNotice, setSessionNotice] = useState('');

  const clearAuth = useCallback((notice = '') => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  const saveAuth = useCallback((nextToken, nextUser) => {
    localStorage.setItem(TOKEN_KEY, nextToken);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
    setSessionNotice('');
  }, []);

  // Automatically expire the client session when the JWT `exp` timestamp is reached.
  useEffect(() => {
    if (!token) return undefined;
    const payload = decodeJwtPayload(token);
    if (!payload?.exp) return undefined;

    const msUntilExpiry = payload.exp * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      const timer = setTimeout(() => {
        clearAuth('Your session has expired. Please log in again.');
      }, 0);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      clearAuth('Your session has expired. Please log in again.');
    }, msUntilExpiry);

    return () => clearTimeout(timer);
  }, [token, clearAuth]);

  const apiRequest = useCallback(
    async (url, options = {}) => {
      const headers = {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const targetUrl = url.startsWith('http') ? url : `${API_BASE}${url}`;
      const response = await fetch(targetUrl, { ...options, headers });
      const data = await response.json().catch(() => null);

      if (response.status === 401 && token) {
        clearAuth(data?.message || 'Your session has expired. Please log in again.');
      }

      if (!response.ok) {
        const fallbackMessage =
          response.status >= 500 && !data?.message
            ? 'Unable to reach the authentication server. Please ensure the backend is running and try again.'
            : 'Request failed';
        const error = new Error(data?.message || fallbackMessage);
        error.status = response.status;
        error.code = data?.code;
        throw error;
      }

      return data || {};
    },
    [token, clearAuth]
  );

  const register = async ({ name, email, password, role }) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, role }),
    });
    if (data.token && data.user) {
      saveAuth(data.token, data.user);
    }
    return data;
  };

  const verifyEmail = useCallback(
    async (verificationToken) => {
      return apiRequest(`/api/auth/verify-email?token=${encodeURIComponent(verificationToken)}`);
    },
    [apiRequest]
  );

  const resendVerification = async (email) => {
    return apiRequest('/api/auth/resend-verification', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const forgotPassword = async (email) => {
    return apiRequest('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  };

  const resetPassword = async ({ token: resetToken, password }) => {
    return apiRequest('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token: resetToken, password }),
    });
  };

  const login = async ({ email, password }) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    saveAuth(data.token, data.user);
    return data;
  };

  const logout = async () => {
    try {
      if (token) {
        await apiRequest('/api/auth/logout', { method: 'POST' });
      }
    } catch {
      // Clear local session even if server token was already expired
    } finally {
      clearAuth('');
    }
  };

  const payload = token ? decodeJwtPayload(token) : null;
  const expiresAt = payload?.exp ? payload.exp * 1000 : null;
  const issuedAt = payload?.iat ? payload.iat * 1000 : null;

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        isAuthenticated: Boolean(token && user),
        expiresAt,
        issuedAt,
        sessionNotice,
        clearSessionNotice: () => setSessionNotice(''),
        register,
        verifyEmail,
        resendVerification,
        forgotPassword,
        resetPassword,
        login,
        logout,
        apiRequest,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
