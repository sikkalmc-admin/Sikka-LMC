import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

export type MasterType = 'plant' | 'carrier' | 'vehicle' | 'vendors' | 'customers';

export interface BaseMaster {
  id: string;
  createdAt: string;
}

export interface Plant extends BaseMaster {
  plant_id: string;
  plant_name: string;
  location: string;
  status: 'Active' | 'Inactive';
}

export interface Carrier extends BaseMaster {
  plant: string;
  carrierId: string;
  name: string;
  address: string;
  gstin: string;
  pan: string;
  stateName: string;
  stateCode: string;
  mobile: string;
  phone: string;
  email: string;
  website: string;
  logo?: string;
  terms?: string;
}

export interface Vehicle extends BaseMaster {
  vehicleNumber: string;
  driverName: string;
  driverMobile: string;
  ownerName: string;
  fleetType: 'Own Fleet' | 'Contract';
}

export interface Vendor extends BaseMaster {
  transporterName: string;
  mobile: string;
  phone: string;
  address: string;
  route: string;
  status: 'Active' | 'Inactive';
}

export interface Customer extends BaseMaster {
  plant: string;
  name: string;
  address: string;
  city: string;
  postalCode: string;
  gstin: string;
  type: 'Consignor' | 'Consignee - Ship To Party';
  status: 'Active' | 'Inactive';
}

interface MasterDataContextType {
  data: Record<MasterType, any[]>;
  addItem: (type: MasterType, item: any) => void;
  bulkAddItems: (type: MasterType, items: any[]) => void;
  updateItem: (type: MasterType, item: any) => void;
  deleteItem: (type: MasterType, id: string) => void;
  resetToMockData: () => void;
}

const MasterDataContext = createContext<MasterDataContextType | undefined>(undefined);

const mockData: Record<MasterType, any[]> = {
  plant: [
    { id: '1', plant_id: 'PL001', plant_name: 'Delhi Main Plant', location: 'Industrial Area, Phase 1', status: 'Active', createdAt: '2026-03-01T10:00:00Z' },
    { id: '2', plant_id: 'PL002', plant_name: 'Ghaziabad Hub', location: 'Sector 45, Gurgaon', status: 'Active', createdAt: '2026-03-02T11:00:00Z' },
    { id: '3', plant_id: 'PL003', plant_name: 'Mumbai Port', location: 'Port Area, Mumbai', status: 'Active', createdAt: '2026-03-03T12:00:00Z' },
  ],
  carrier: [
    { id: '1', plant: 'Delhi Main Plant', carrierId: 'CR001', name: 'Blue Dart Express', address: 'Mumbai Hub', gstin: '27AAAAA0000A1Z5', pan: 'AAAAA0000A', stateName: 'Maharashtra', stateCode: '27', mobile: '9876543210', phone: '022-1234567', email: 'contact@bluedart.com', website: 'bluedart.com', createdAt: '2026-03-01T09:00:00Z' },
  ],
  vehicle: [
    { id: '1', vehicleNumber: 'HR55AB1234', driverName: 'Suresh Kumar', driverMobile: '9988776655', ownerName: 'Sikka Logistics', fleetType: 'Own Fleet', createdAt: '2026-03-10T14:00:00Z' },
    { id: '2', vehicleNumber: 'DL01CA5678', driverName: 'Ramesh Singh', driverMobile: '8877665544', ownerName: 'Raj Transporters', fleetType: 'Contract', createdAt: '2026-03-11T15:00:00Z' },
  ],
  vendors: [
    { id: '1', transporterName: 'Gati KWE', mobile: '9000011111', phone: '011-22223333', address: 'Okhla Phase 3', route: 'Delhi-Mumbai', status: 'Active', createdAt: '2026-03-05T12:00:00Z' },
    { id: '2', transporterName: 'SafeXpress', mobile: '9111122222', phone: '011-33334444', address: 'Gurgaon Sector 18', route: 'Delhi-Bangalore', status: 'Active', createdAt: '2026-03-06T13:00:00Z' },
  ],
  customers: [
    { id: '1', plant: 'Delhi Main Plant', name: 'Reliance Industries', address: 'Jamnagar, Gujarat', city: 'Jamnagar', postalCode: '361140', gstin: '24AAAAA0000A1Z5', type: 'Consignor', status: 'Active', createdAt: '2026-03-08T10:00:00Z' },
    { id: '2', plant: 'Delhi Main Plant', name: 'Tata Steel', address: 'Jamshedpur, Jharkhand', city: 'Jamshedpur', postalCode: '831001', gstin: '20AAAAA0000A1Z5', type: 'Consignee - Ship To Party', status: 'Active', createdAt: '2026-03-09T11:00:00Z' },
    { id: '3', plant: 'Ghaziabad Hub', name: 'Adani Wilmar', address: 'Mundra, Gujarat', city: 'Mundra', postalCode: '370421', gstin: '24BBBBB0000B1Z5', type: 'Consignor', status: 'Active', createdAt: '2026-03-10T12:00:00Z' },
  ],
};

const STORAGE_KEY = 'user_data_master_data';

export function MasterDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Record<MasterType, any[]>>(() => {
    const storedData = localStorage.getItem(STORAGE_KEY);
    if (storedData) {
      try {
        return JSON.parse(storedData);
      } catch (e) {
        console.error('Failed to parse stored master data', e);
      }
    }
    return mockData;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const addItem = (type: MasterType, item: any) => {
    setData(prev => ({
      ...prev,
      [type]: [item, ...prev[type]]
    }));
  };

  const bulkAddItems = (type: MasterType, items: any[]) => {
    setData(prev => ({
      ...prev,
      [type]: [...items, ...prev[type]]
    }));
  };

  const updateItem = (type: MasterType, item: any) => {
    setData(prev => ({
      ...prev,
      [type]: prev[type].map(i => i.id === item.id ? item : i)
    }));
  };

  const deleteItem = (type: MasterType, id: string) => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to delete this item?')) {
        return;
      }
    }
    setData(prev => ({
      ...prev,
      [type]: prev[type].filter(i => i.id !== id)
    }));
  };

  const resetToMockData = () => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to reset all user data to mock data? This cannot be undone.')) {
        return;
      }
    }
    setData(mockData);
  };

  return (
    <MasterDataContext.Provider value={{ data, addItem, bulkAddItems, updateItem, deleteItem, resetToMockData }}>
      {children}
    </MasterDataContext.Provider>
  );
}

export function useMasterData() {
  const context = useContext(MasterDataContext);
  if (context === undefined) {
    throw new Error('useMasterData must be used within a MasterDataProvider');
  }
  return context;
}
