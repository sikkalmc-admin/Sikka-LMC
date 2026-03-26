import React, { createContext, useContext, useState, useEffect } from 'react';
import { VehicleIconSetting, VehicleGPS } from '@/types';

interface GPSContextType {
  iconSettings: VehicleIconSetting[];
  addIconSetting: (setting: Omit<VehicleIconSetting, 'id'>) => void;
  removeIconSetting: (id: string) => void;
  updateIconSetting: (setting: VehicleIconSetting) => void;
  globalIconUrl: string | null;
  setGlobalIconUrl: (url: string | null) => void;
  gpsData: VehicleGPS[];
  loading: boolean;
  error: string | null;
  refreshGPSData: () => Promise<void>;
  resetToMockData: () => void;
}

const GPSContext = createContext<GPSContextType | undefined>(undefined);

export function GPSProvider({ children }: { children: React.ReactNode }) {
  const [iconSettings, setIconSettings] = useState<VehicleIconSetting[]>(() => {
    const saved = localStorage.getItem('gps_icon_settings');
    return saved ? JSON.parse(saved) : [];
  });

  const [globalIconUrl, setGlobalIconUrlState] = useState<string | null>(() => {
    return localStorage.getItem('gps_global_icon_url');
  });

  const [gpsData, setGpsData] = useState<VehicleGPS[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('gps_icon_settings', JSON.stringify(iconSettings));
  }, [iconSettings]);

  useEffect(() => {
    if (globalIconUrl) {
      localStorage.setItem('gps_global_icon_url', globalIconUrl);
    } else {
      localStorage.removeItem('gps_global_icon_url');
    }
  }, [globalIconUrl]);

  const setGlobalIconUrl = (url: string | null) => {
    setGlobalIconUrlState(url);
  };

  const addIconSetting = (setting: Omit<VehicleIconSetting, 'id'>) => {
    const newSetting = { ...setting, id: crypto.randomUUID() };
    setIconSettings(prev => [...prev, newSetting]);
  };

  const removeIconSetting = (id: string) => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to remove this icon setting?')) {
        return;
      }
    }
    setIconSettings(prev => prev.filter(s => s.id !== id));
  };

  const updateIconSetting = (setting: VehicleIconSetting) => {
    setIconSettings(prev => prev.map(s => s.id === setting.id ? setting : s));
  };

  const resetToMockData = () => {
    if (process.env.PRESERVE_USER_DATA === 'true') {
      if (!window.confirm('PRESERVE_USER_DATA is enabled. Are you sure you want to reset all GPS settings? This cannot be undone.')) {
        return;
      }
    }
    setIconSettings([]);
    setGlobalIconUrl(null);
  };

  const refreshGPSData = async () => {
    setLoading(true);
    setError(null);
    try {
      // Use the proxy endpoint to avoid CORS issues
      const response = await fetch('/api/gps/wheelseye');
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Failed to fetch GPS data');
      }
      
      const result = await response.json();
      
      let rawList: any[] = [];
      
      // Handle the specific WheelsEye structure: { data: { list: [...] } }
      if (result.data && Array.isArray(result.data.list)) {
        rawList = result.data.list;
      } else if (result.success && Array.isArray(result.data)) {
        rawList = result.data;
      } else if (Array.isArray(result)) {
        rawList = result;
      } else if (Array.isArray(result.data)) {
        rawList = result.data;
      }

      // Map the raw data to our VehicleGPS interface
      const mappedData: VehicleGPS[] = rawList.map(item => ({
        vehicleNumber: item.vehicleNumber || item.vehicleNo || 'Unknown',
        lat: Number(item.latitude || item.lat || 0),
        lng: Number(item.longitude || item.lng || 0),
        speed: Number(item.speed || 0),
        lastUpdate: item.dttime || item.createdDateReadable || item.lastUpdate || new Date().toISOString(),
        status: (item.ignition === true || item.ignition === 1 || item.ignition === 'true') ? 'Moving' : 'Idle',
        address: item.address || '',
        ignition: item.ignition === true || item.ignition === 1 || item.ignition === 'true'
      }));

      setGpsData(mappedData);
    } catch (err) {
      console.error('GPS Fetch Error:', err);
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshGPSData();
    const interval = setInterval(refreshGPSData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, []);

  return (
    <GPSContext.Provider value={{
      iconSettings,
      addIconSetting,
      removeIconSetting,
      updateIconSetting,
      globalIconUrl,
      setGlobalIconUrl,
      gpsData,
      loading,
      error,
      refreshGPSData,
      resetToMockData
    }}>
      {children}
    </GPSContext.Provider>
  );
}

export function useGPS() {
  const context = useContext(GPSContext);
  if (context === undefined) {
    throw new Error('useGPS must be used within a GPSProvider');
  }
  return context;
}
