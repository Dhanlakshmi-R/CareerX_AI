import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext({});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMe();
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('careerx:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('careerx:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setUser(data);
    return data;
  };

  const signup = async (name, email, password, profile = {}) => {
    const { data } = await api.post('/auth/register', {
      name,
      email,
      password,
      college: profile.college || undefined,
      degree: profile.degree || undefined,
      department: profile.department || undefined,
      graduationYear: profile.graduationYear || undefined,
      phone: profile.phone || undefined,
      cgpa: profile.cgpa === '' || profile.cgpa === undefined ? undefined : profile.cgpa,
      location: profile.location || undefined,
    });
    setUser(data);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setUser(null);
    }
  };

  const refreshUser = async () => fetchMe();

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
