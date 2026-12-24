import React, { createContext, useContext, useEffect, useState } from 'react';
import { apiFetch } from '../services/api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('sl_token');
    if (!token) {
      setLoading(false);
      return;
    }
    apiFetch('/auth/me')
      .then((res) => setUser(res.user))
      .catch(() => {
        localStorage.removeItem('sl_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const loginWithToken = (token, userData) => {
    localStorage.setItem('sl_token', token);
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem('sl_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const res = await apiFetch('/auth/me');
    setUser(res.user);
    return res.user;
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginWithToken, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
