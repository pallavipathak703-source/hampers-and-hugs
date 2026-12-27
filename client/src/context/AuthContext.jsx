import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiUrl, parseJsonResponse, getFriendlyFetchError } from '../utils/api';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [admin, setAdmin] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('hnh_admin_token') || null);
  const [loading, setLoading] = useState(true);

  // Check auth on mount (supports both HTTP-only cookie and Bearer token)
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const res = await fetch(apiUrl('/api/auth/me'), {
          credentials: 'include',
          headers,
        });
        if (res.ok) {
          const data = await parseJsonResponse(res);
          setAdmin(data.admin || null);
        } else if (res.status === 401) {
          localStorage.removeItem('hnh_admin_token');
          setToken(null);
          setAdmin(null);
        }
      } catch (err) {
        console.warn('Auth check failed:', getFriendlyFetchError(err));
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [token]);

  const login = async (usernameOrEmail, password) => {
    try {
      const res = await fetch(apiUrl('/api/auth/login'), {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ usernameOrEmail, password }),
      });

      const data = await parseJsonResponse(res);

      if (!res.ok) {
        return { success: false, message: data.message || 'Login failed' };
      }

      setAdmin(data.admin);
      if (data.token) {
        setToken(data.token);
        localStorage.setItem('hnh_admin_token', data.token);
      }
      return { success: true };
    } catch (err) {
      return { success: false, message: getFriendlyFetchError(err, 'Login failed') };
    }
  };

  const logout = async () => {
    try {
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      await fetch(apiUrl('/api/auth/logout'), {
        method: 'POST',
        credentials: 'include',
        headers,
      });
    } catch {
      // Ignore network errors on logout
    } finally {
      setAdmin(null);
      setToken(null);
      localStorage.removeItem('hnh_admin_token');
    }
  };

  return (
    <AuthContext.Provider
      value={{
        admin,
        token,
        isAuthenticated: !!admin,
        loading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
