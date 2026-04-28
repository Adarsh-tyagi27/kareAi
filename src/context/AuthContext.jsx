/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext(null);

const API_BASE = (import.meta.env.VITE_API_BASE || '').replace(/\/$/, '');
const getApiUrl = (path) => `${API_BASE}${path}`;
const CSRF_EXEMPT_PATHS = new Set([
  '/api/auth/login',
  '/api/auth/signup',
  '/api/auth/verify-email',
  '/api/auth/resend-verification',
  '/api/auth/2fa/verify-login',
]);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);
  const [csrfToken, setCsrfToken] = useState('');

  useEffect(() => {
    const verifySession = async () => {
      try {
        const response = await fetch(getApiUrl('/api/auth/me'), {
          credentials: 'include',
        });

        if (!response.ok) {
          setCurrentUser(null);
          window.localStorage.removeItem('careai.auth.user');
          return;
        }

        const data = await response.json();
        setCurrentUser(data.user);
      } catch {
        setCurrentUser(null);
      } finally {
        setSessionChecked(true);
      }
    };

    verifySession();
  }, []);

  const ensureCsrfToken = async (forceRefresh = false) => {
    if (csrfToken && !forceRefresh) {
      return csrfToken;
    }

    const response = await fetch(getApiUrl('/api/csrf-token'), {
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error('Unable to initialize request security.');
    }

    const data = await response.json();
    const nextToken = typeof data?.csrfToken === 'string' ? data.csrfToken : '';

    if (!nextToken) {
      throw new Error('Missing CSRF token from server.');
    }

    setCsrfToken(nextToken);
    return nextToken;
  };

  const apiFetch = async (path, options = {}) => {
    const method = (options.method || 'GET').toUpperCase();
    const headers = new Headers(options.headers || {});
    const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
    const requiresCsrf = !['GET', 'HEAD', 'OPTIONS'].includes(method) && !CSRF_EXEMPT_PATHS.has(path);

    if (!isFormData && options.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }

    const executeFetch = async (tokenToUse) => {
      const requestHeaders = new Headers(headers);
      if (tokenToUse) {
        requestHeaders.set('X-CSRF-Token', tokenToUse);
      }

      return fetch(getApiUrl(path), {
        ...options,
        credentials: 'include',
        headers: requestHeaders,
      });
    };

    const token = requiresCsrf ? await ensureCsrfToken() : '';
    let response = await executeFetch(token);

    if (requiresCsrf && response.status === 403) {
      const refreshedToken = await ensureCsrfToken(true);
      response = await executeFetch(refreshedToken);
    }

    if (response.status === 401) {
      setCurrentUser(null);
      window.localStorage.removeItem('careai.auth.user');
    }

    return response;
  };

  const signup = async ({ name, email, password }) => {
    try {
      const response = await fetch(getApiUrl('/api/auth/signup'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        return {
          ok: false,
          error: typeof data?.error === 'string'
            ? data.error
            : 'Unable to create account. Please try again.',
        };
      }

      if (data.requiresVerification) {
        return { ok: true, requiresVerification: true, message: data.message };
      }

      setCurrentUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server. Please try again.' };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const response = await fetch(getApiUrl('/api/auth/login'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      let data = {};
      try {
        data = await response.json();
      } catch {
        data = {};
      }

      if (!response.ok) {
        return {
          ok: false,
          error: typeof data?.error === 'string'
            ? data.error
            : 'Invalid email or password.',
        };
      }

      if (data.requiresTwoFactor) {
        return {
          ok: true,
          requiresTwoFactor: true,
          challengeId: data.challengeId,
        };
      }

      setCurrentUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server. Please try again.' };
    }
  };

  const logout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear the local session state even if the network request fails.
    }

    setCurrentUser(null);
    window.localStorage.removeItem('careai.auth.user');
  };

  const updateCurrentUser = async (updates) => {
    if (!currentUser?.id) {
      return { ok: false, error: 'No active user session.' };
    }

    try {
      const response = await apiFetch('/api/users/me', {
        method: 'PUT',
        body: JSON.stringify(updates),
      });
      const data = await response.json();

      if (!response.ok) {
        return { ok: false, error: data.error || 'Unable to update account.' };
      }

      setCurrentUser(data);
      return { ok: true, user: data };
    } catch {
      return { ok: false, error: 'Unable to connect to the server.' };
    }
  };

  const value = {
    currentUser,
    setCurrentUser,
    isAuthenticated: Boolean(currentUser),
    authToken: null,
    sessionChecked,
    login,
    logout,
    signup,
    updateCurrentUser,
    apiFetch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
