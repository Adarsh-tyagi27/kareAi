import { createContext, useContext, useMemo, useState } from 'react';

const SESSION_STORAGE_KEY = 'careai.auth.session';

const AuthContext = createContext(null);

const readStorage = (key, fallbackValue) => {
  if (typeof window === 'undefined') {
    return fallbackValue;
  }

  try {
    const value = window.localStorage.getItem(key);
    return value ? JSON.parse(value) : fallbackValue;
  } catch {
    return fallbackValue;
  }
};

const writeStorage = (key, value) => {
  if (typeof window === 'undefined') {
    return;
  }

  window.localStorage.setItem(key, JSON.stringify(value));
};

const getApiBase = () => `http://${window.location.hostname}:3001`;

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() =>
    readStorage(SESSION_STORAGE_KEY, {
      user: null,
      token: null
    })
  );

  const currentUser = session?.user || null;
  const authToken = session?.token || null;

  const persistSession = (nextSession) => {
    setSession(nextSession);

    if (nextSession?.token && nextSession?.user) {
      writeStorage(SESSION_STORAGE_KEY, nextSession);
      return;
    }

    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  };

  const apiFetch = async (path, options = {}) => {
    const headers = {
      ...(options.headers || {})
    };

    if (authToken) {
      headers.Authorization = `Bearer ${authToken}`;
    }

    const response = await fetch(`${getApiBase()}${path}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      persistSession({ user: null, token: null });
    }

    return response;
  };

  const signup = async ({ name, email, password }) => {
    try {
      const response = await fetch(`${getApiBase()}/api/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name, email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        return { ok: false, error: data.error || 'Unable to create account.' };
      }

      persistSession({
        user: data.user,
        token: data.token
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server.' };
    }
  };

  const login = async ({ email, password }) => {
    try {
      const response = await fetch(`${getApiBase()}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (!response.ok) {
        return { ok: false, error: data.error || 'Invalid email or password.' };
      }

      persistSession({
        user: data.user,
        token: data.token
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to connect to the server.' };
    }
  };

  const logout = async () => {
    try {
      if (authToken) {
        await apiFetch('/api/auth/logout', {
          method: 'POST'
        });
      }
    } catch {
      // Ignore logout network errors and always clear local session.
    }

    persistSession({ user: null, token: null });
  };

  const updateCurrentUser = async (updates) => {
    if (!currentUser?.id) {
      return { ok: false, error: 'No active user session.' };
    }

    try {
      const response = await apiFetch('/api/users/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (!response.ok) {
        return { ok: false, error: data.error || 'Unable to update account.' };
      }

      persistSession({
        user: data,
        token: authToken
      });
      return { ok: true, user: data };
    } catch {
      return { ok: false, error: 'Unable to connect to the server.' };
    }
  };

  const value = useMemo(
    () => ({
      currentUser,
      isAuthenticated: Boolean(currentUser),
      authToken,
      login,
      logout,
      signup,
      updateCurrentUser,
      apiFetch
    }),
    [currentUser, authToken]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}
