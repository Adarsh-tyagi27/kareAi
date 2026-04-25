import { createContext, useContext, useEffect, useMemo, useState } from 'react';

// ─── Auth Context ─────────────────────────────────────────────────────────────
// Session tokens are stored in HttpOnly cookies (set by the server) so they
// are inaccessible to JavaScript and immune to XSS-based token theft.
// localStorage is used ONLY for the user metadata object (non-sensitive).
// The real auth gate is the server-side cookie; the local user object is a
// UI convenience and is re-validated on every page load via /api/auth/me.

const AuthContext = createContext(null);

const getApiBase = () => `http://${window.location.hostname}:3001`;

export function AuthProvider({ children }) {
  // State starts null — populated by /api/auth/me check on mount.
  // Role and profile data are NEVER stored in localStorage (XSS risk).
  const [currentUser, setCurrentUser] = useState(null);
  const [sessionChecked, setSessionChecked] = useState(false);

  // ─── Verify session cookie on mount ────────────────────────────────────────
  useEffect(() => {
    const verifySession = async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/auth/me`, { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          setCurrentUser(data.user);
        } else {
          setCurrentUser(null);
          // Clear any stale localStorage data from old sessions
          window.localStorage.removeItem('careai.auth.user');
        }
      } catch {
        // Network error — keep null state
      } finally {
        setSessionChecked(true);
      }
    };
    verifySession();
  }, []);

  // ─── Core fetch wrapper ───────────────────────────────────────────────────
  // Always passes credentials: 'include' so the HttpOnly session cookie is
  // sent with every API request. Never manually attaches a token.
  const apiFetch = async (path, options = {}) => {
    const response = await fetch(`${getApiBase()}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    if (response.status === 401) {
      setCurrentUser(null);
      writeUser(null);
    }

    return response;
  };

  // ─── signup ───────────────────────────────────────────────────────────────
  const signup = async ({ name, email, password }) => {
    try {
      const response = await fetch(`${getApiBase()}/api/auth/signup`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      let data = {};
      try { data = await response.json(); } catch { /* not valid JSON */ }
      if (!response.ok) {
        return { ok: false, error: typeof data?.error === 'string' ? data.error : 'Unable to create account. Please try again.' };
      }
      if (data.requiresVerification) return { ok: true, requiresVerification: true, message: data.message };
      setCurrentUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server. Please try again.' };
    }
  };

  // ─── login ────────────────────────────────────────────────────────────────
  const login = async ({ email, password }) => {
    try {
      const response = await fetch(`${getApiBase()}/api/auth/login`, {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      let data = {};
      try { data = await response.json(); } catch { /* not valid JSON */ }
      if (!response.ok) return { ok: false, error: typeof data?.error === 'string' ? data.error : 'Invalid email or password.' };
      if (data.requiresTwoFactor) return { ok: true, requiresTwoFactor: true, challengeId: data.challengeId };
      setCurrentUser(data.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server. Please try again.' };
    }
  };

  // ─── logout ───────────────────────────────────────────────────────────────
  const logout = async () => {
    try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch { /* always clear */ }
    setCurrentUser(null);
    window.localStorage.removeItem('careai.auth.user');
  };

  // ─── updateCurrentUser ────────────────────────────────────────────────────
  const updateCurrentUser = async (updates) => {
    if (!currentUser?.id) return { ok: false, error: 'No active user session.' };
    try {
      const response = await apiFetch('/api/users/me', { method: 'PUT', body: JSON.stringify(updates) });
      const data = await response.json();
      if (!response.ok) return { ok: false, error: data.error || 'Unable to update account.' };
      setCurrentUser(data);
      return { ok: true, user: data };
    } catch {
      return { ok: false, error: 'Unable to connect to the server.' };
    }
  };

  const value = useMemo(() => ({
    currentUser, setCurrentUser,
    isAuthenticated: Boolean(currentUser),
    authToken: null,
    sessionChecked, login, logout, signup, updateCurrentUser, apiFetch,
  }), [currentUser, sessionChecked]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
