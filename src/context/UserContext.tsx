import React, { createContext, useContext, useState, useEffect } from 'react';

export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Inactive';
  phone: string;
  username: string;
  password?: string;
  pageAccess: string[];
  plantAccess: string[];
}

interface UserContextType {
  users: User[];
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (user: User) => void;
  deleteUser: (id: string) => void;
  resetToMockData: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

const mockUsers: User[] = [
  { 
    id: '1', 
    name: 'Ajay Somra', 
    email: 'ajay@sikka.com', 
    role: 'Admin', 
    status: 'Active', 
    phone: '+919876543210',
    username: 'ajaysomra',
    password: 'Mayank@2012',
    pageAccess: ['Dashboard', 'Trip Board', 'Gate Entry', 'Admin', 'Report Analysis', 'Tracking', 'Freight', 'User Management'],
    plantAccess: ['Delhi Main Plant', 'Ghaziabad Hub', 'Mumbai Port']
  },
  { 
    id: '2', 
    name: 'Mayank Sikka', 
    email: 'mayank@sikka.com', 
    role: 'Manager', 
    status: 'Active', 
    phone: '+918877665544',
    username: 'mayank',
    password: 'Sikka@123',
    pageAccess: ['Dashboard', 'Trip Board', 'Gate Entry', 'Report Analysis'],
    plantAccess: ['Delhi Main Plant']
  },
  { 
    id: '3', 
    name: 'Rajesh Kumar', 
    email: 'rajesh@sikka.com', 
    role: 'Operator', 
    status: 'Inactive', 
    phone: '+917766554433',
    username: 'rajesh',
    password: 'Sikka@123',
    pageAccess: ['Dashboard', 'Trip Board', 'Gate Entry'],
    plantAccess: ['Ghaziabad Hub']
  },
  { 
    id: '4', 
    name: 'Suresh Pal', 
    email: 'suresh@sikka.com', 
    role: 'Operator', 
    status: 'Active', 
    phone: '+916655443322',
    username: 'suresh',
    password: 'Sikka@123',
    pageAccess: ['Dashboard', 'Trip Board', 'Gate Entry'],
    plantAccess: ['Mumbai Port']
  },
];

const STORAGE_KEY = 'user_data_users';

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
            // Patch missing passwords and force update admin username if it's the old one
            return parsed.map((u: User) => {
              // Migrate old page names to new ones
              const migratedPageAccess = (u.pageAccess || []).map(p => {
                if (p === 'Admin Panel') return 'Admin';
                if (p === 'Reports') return 'Report Analysis';
                return p;
              });

              if (u.id === '1' && (u.username === 'ajay' || !u.username)) {
                return {
                  ...u,
                  username: 'ajaysomra',
                  password: u.password || 'Mayank@2012',
                  pageAccess: migratedPageAccess
                };
              }
              return {
                ...u,
                password: u.password || 'Sikka@123',
                pageAccess: migratedPageAccess
              };
            });
        }
      } catch (e) {
        console.error('Failed to parse users from localStorage', e);
      }
    }
    return mockUsers;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(users));
  }, [users]);

  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser = {
      ...userData,
      id: Math.random().toString(36).substr(2, 9),
    };
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
  };

  const deleteUser = (id: string) => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('Are you sure you want to delete this user? This action is permanent.')) {
        return;
      }
    }
    setUsers(prev => prev.filter(u => u.id !== id));
  };

  const resetToMockData = () => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to reset all user data to mock data? This cannot be undone.')) {
        return;
      }
    }
    setUsers(mockUsers);
  };

  return (
    <UserContext.Provider value={{ users, addUser, updateUser, deleteUser, resetToMockData }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUsers() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUsers must be used within a UserProvider');
  }
  return context;
}
