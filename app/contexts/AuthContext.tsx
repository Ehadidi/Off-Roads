'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id?: number;
  name?: string;
  email?: string;
  [key: string]: unknown;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  deviceId: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userData: User, token: string, deviceId?: string | null) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  setDeviceId: (value: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [deviceId, setDeviceIdState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!token && !!user;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      const storedDeviceId = localStorage.getItem('device_id');

      if (storedToken && storedUser) {
        const parsedUser = JSON.parse(storedUser);
        setToken(storedToken);
        setUser(parsedUser);
        setDeviceIdState(storedDeviceId);
      }
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('device_id');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleExternalLogout = () => {
      setUser(null);
      setToken(null);
      setDeviceIdState(null);
    };

    window.addEventListener('auth:logout', handleExternalLogout);
    return () => window.removeEventListener('auth:logout', handleExternalLogout);
  }, []);

  const setDeviceId = (value: string | null) => {
    setDeviceIdState(value);

    if (typeof window !== 'undefined') {
      if (value) {
        localStorage.setItem('device_id', value);
      } else {
        localStorage.removeItem('device_id');
      }
    }
  };

  const login = (userData: User, authToken: string, nextDeviceId?: string | null) => {
    setUser(userData);
    setToken(authToken);

    const resolvedDeviceId = nextDeviceId ?? null;
    setDeviceIdState(resolvedDeviceId);

    if (typeof window !== 'undefined') {
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(userData));
      if (resolvedDeviceId) {
        localStorage.setItem('device_id', resolvedDeviceId);
      } else {
        localStorage.removeItem('device_id');
      }
      document.cookie = `token=${authToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    setDeviceIdState(null);

    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('device_id');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('device_id');
      document.cookie = 'token=; path=/; max-age=0';
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);

      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    }
  };


  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        deviceId,
        isAuthenticated,
        isLoading,
        login,
        logout,
        updateUser,
        setDeviceId,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
