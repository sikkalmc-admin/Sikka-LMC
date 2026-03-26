import React, { createContext, useContext, useState } from 'react';
import { useUsers, User } from './UserContext';

interface AuthContextType {
  isAuthenticated: boolean;
  user: User | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { users } = useUsers();
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return localStorage.getItem('sikka_auth') === 'true';
  });
  const [user, setUser] = useState<User | null>(() => {
    const savedUser = localStorage.getItem('sikka_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const login = (username: string, password: string) => {
    if (!username || !password) return false;
    
    // Check against UserContext users
    const foundUser = users.find(u => 
      u.username?.toLowerCase() === username.toLowerCase() && 
      u.password === password
    );
    
    if (foundUser) {
      if (foundUser.status !== 'Active') {
        return false;
      }
      setIsAuthenticated(true);
      setUser(foundUser);
      localStorage.setItem('sikka_auth', 'true');
      localStorage.setItem('sikka_user', JSON.stringify(foundUser));
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setUser(null);
    localStorage.removeItem('sikka_auth');
    localStorage.removeItem('sikka_user');
  };

  return (
    <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
