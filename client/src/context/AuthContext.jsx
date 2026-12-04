import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deliveryCity, setDeliveryCity] = useState(
    () => localStorage.getItem('foodflow_city') || 'All Cities'
  );

  const loadCurrentUser = useCallback(async () => {
    const token = localStorage.getItem('foodflow_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.user);
    } catch {
      localStorage.removeItem('foodflow_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const updateDeliveryCity = (city) => {
    setDeliveryCity(city);
    localStorage.setItem('foodflow_city', city);
  };

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('foodflow_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    localStorage.setItem('foodflow_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem('foodflow_token');
    setUser(null);
  };

  const updateProfile = async (payload) => {
    const res = await api.patch('/auth/profile', payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const toggleFavorite = async (restaurantId) => {
    const res = await api.patch(`/auth/favorites/${restaurantId}`);
    setUser((prev) => (prev ? { ...prev, favorites: res.data.favorites } : prev));
    return res.data.isFavorite;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        deliveryCity,
        updateDeliveryCity,
        login,
        register,
        logout,
        updateProfile,
        toggleFavorite,
        refreshUser: loadCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
