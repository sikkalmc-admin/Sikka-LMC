import React, { createContext, useContext, useState, ReactNode, useEffect, useMemo } from 'react';
import { GateEntry } from '@/types';
import { formatDateTime } from '@/utils';
import { useAuth } from './AuthContext';

interface GateEntryContextType {
  entries: GateEntry[];
  addEntry: (entry: GateEntry) => void;
  updateEntry: (id: string, updates: Partial<GateEntry>) => void;
  deleteEntry: (id: string) => void;
  resetToMockData: () => void;
  currentTime: string;
}

const GateEntryContext = createContext<GateEntryContextType | undefined>(undefined);

const mockEntries: GateEntry[] = [
  { id: '1', plant: 'Delhi Main Plant', vehicleNumber: 'DL01LAC3210', driverName: 'Rajesh Kumar', driverMobile: '9876543210', dlNumber: 'DL-123456789', purpose: 'Loading', entryTime: '20-MAR-2026 10:15', status: 'INSIDE' },
  { id: '2', plant: 'Ghaziabad Hub', vehicleNumber: 'UP12BT2177', driverName: 'Amit Singh', driverMobile: '8877665544', dlNumber: 'UP-987654321', purpose: 'Unloading', entryTime: '20-MAR-2026 09:45', exitTime: '20-MAR-2026 11:30', status: 'OUT', outType: 'Unloaded', material: 'Steel Coils', quantity: 25, uom: 'MT', consignor: 'Sikka Industries & Logistics', fromLocation: 'Ghaziabad', stayHours: '01:45' },
  { id: '3', plant: 'Delhi Main Plant', vehicleNumber: 'HR55AC9988', driverName: 'Suresh Pal', driverMobile: '7766554433', dlNumber: 'HR-112233445', purpose: 'Loading', entryTime: '20-MAR-2026 09:30', status: 'INSIDE' },
  { id: '4', plant: 'Mumbai Port', vehicleNumber: 'MH01AB1234', driverName: 'Vijay Singh', driverMobile: '9988776655', dlNumber: 'MH-123456789', purpose: 'Loading', entryTime: '20-MAR-2026 08:00', status: 'INSIDE' },
  { id: '5', plant: 'Delhi Main Plant', vehicleNumber: 'DL01GB5566', driverName: 'Karan Johar', driverMobile: '9811223344', dlNumber: 'DL-998877665', purpose: 'Loading', entryTime: '20-MAR-2026 11:00', status: 'INSIDE' },
  { id: '6', plant: 'Delhi Main Plant', vehicleNumber: 'DL01ZZ9999', driverName: 'Pending', driverMobile: '9999999999', dlNumber: 'PENDING', purpose: 'Loading', status: 'UPCOMING', route: 'Delhi → Mumbai', assignedQty: 50, tripId: 'TRP-001' },
];

const STORAGE_KEY = 'user_data_gate_entries';

export function GateEntryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [entries, setEntries] = useState<GateEntry[]>(() => {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (storedData) {
      try {
        return JSON.parse(storedData);
      } catch (e) {
        console.error('Failed to parse stored gate entries', e);
      }
    }
    return mockEntries;
  });
  const [currentTime, setCurrentTime] = useState(formatDateTime(new Date()));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(formatDateTime(new Date())), 1000);
    return () => clearInterval(timer);
  }, []);

  const filteredEntries = useMemo(() => {
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return entries;
    }
    return entries.filter(entry => 
      user.plantAccess.some(ap => ap.toLowerCase() === (entry.plant || '').toLowerCase())
    );
  }, [entries, user]);

  const addEntry = (entry: GateEntry) => {
    setEntries([entry, ...entries]);
  };

  const updateEntry = (id: string, updates: Partial<GateEntry>) => {
    setEntries(entries.map(e => e.id === id ? { ...e, ...updates } : e));
  };

  const deleteEntry = (id: string) => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to delete this entry?')) {
        return;
      }
    }
    setEntries(entries.filter(e => e.id !== id));
  };

  const resetToMockData = () => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to reset all user data to mock data? This cannot be undone.')) {
        return;
      }
    }
    setEntries(mockEntries);
  };

  return (
    <GateEntryContext.Provider value={{ entries: filteredEntries, addEntry, updateEntry, deleteEntry, resetToMockData, currentTime }}>
      {children}
    </GateEntryContext.Provider>
  );
}

export function useGateEntries() {
  const context = useContext(GateEntryContext);
  if (context === undefined) {
    throw new Error('useGateEntries must be used within a GateEntryProvider');
  }
  return context;
}
