import React, { useState, useMemo, useEffect } from 'react';
import { GoogleMap, useJsApiLoader, Marker, InfoWindow } from '@react-google-maps/api';
import { useSearchParams } from 'react-router-dom';
import { useGPS } from '@/context/GPSContext';
import { useOrders } from '@/context/OrderContext';
import { Truck, MapPin, Navigation, Clock, Activity, AlertTriangle, Package, Factory } from 'lucide-react';
import { cn } from '@/utils';

const containerStyle = {
  width: '100%',
  height: 'calc(100vh - 12rem)'
};

const center = {
  lat: 28.6139,
  lng: 77.2090 // Delhi
};

const mapStyles = [
  {
    "featureType": "administrative",
    "elementType": "labels.text.fill",
    "stylers": [{ "color": "#444444" }]
  },
  {
    "featureType": "landscape",
    "elementType": "all",
    "stylers": [{ "color": "#f2f2f2" }]
  },
  {
    "featureType": "poi",
    "elementType": "all",
    "stylers": [{ "visibility": "off" }]
  },
  {
    "featureType": "road",
    "elementType": "all",
    "stylers": [{ "saturation": -100 }, { "lightness": 45 }]
  },
  {
    "featureType": "road.highway",
    "elementType": "all",
    "stylers": [{ "visibility": "simplified" }]
  },
  {
    "featureType": "road.arterial",
    "elementType": "labels.icon",
    "stylers": [{ "visibility": "off" }]
  },
  {
    "featureType": "transit",
    "elementType": "all",
    "stylers": [{ "visibility": "off" }]
  },
  {
    "featureType": "water",
    "elementType": "all",
    "stylers": [{ "color": "#46bcec" }, { "visibility": "on" }]
  }
];

export default function GPSMap() {
  // Use the provided Google Maps API key from environment variables
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  
  const { isLoaded } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: apiKey || ""
  });

  const { gpsData, iconSettings, globalIconUrl, loading, error, refreshGPSData } = useGPS();
  const { orders } = useOrders();
  const [searchParams] = useSearchParams();
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [geocodedAddress, setGeocodedAddress] = useState<string | null>(null);

  // Handle vehicle selection from query param
  useEffect(() => {
    const vehicleNum = searchParams.get('vehicle');
    if (vehicleNum && gpsData.length > 0) {
      const vehicle = gpsData.find(v => v.vehicleNumber.replace(/\s/g, '').toUpperCase() === vehicleNum.replace(/\s/g, '').toUpperCase());
      if (vehicle) {
        setSelectedVehicle(vehicle);
        if (map) {
          map.panTo({ lat: vehicle.lat, lng: vehicle.lng });
          map.setZoom(15);
        }
      }
    }
  }, [searchParams, gpsData, map]);

  const sortedGpsData = useMemo(() => {
    return [...gpsData].sort((a, b) => {
      // Moving vehicles first (speed > 0)
      if (a.speed > 0 && b.speed === 0) return -1;
      if (a.speed === 0 && b.speed > 0) return 1;
      // Then sort by vehicle number
      return a.vehicleNumber.localeCompare(b.vehicleNumber);
    });
  }, [gpsData]);

  const onLoad = React.useCallback(function callback(m: google.maps.Map) {
    setMap(m);
  }, []);

  const onUnmount = React.useCallback(function callback() {
    setMap(null);
  }, []);

  // Reverse Geocoding when vehicle is selected
  React.useEffect(() => {
    const fetchAddress = async () => {
      if (selectedVehicle) {
        setGeocodedAddress('Fetching address...');
        try {
          const response = await fetch(`/api/maps/geocode?lat=${selectedVehicle.lat}&lng=${selectedVehicle.lng}`);
          const data = await response.json();
          if (data.status === 'OK' && data.results && data.results[0]) {
            setGeocodedAddress(data.results[0].formatted_address);
          } else {
            setGeocodedAddress('Address not found');
          }
        } catch (error) {
          console.error('Geocoding error:', error);
          setGeocodedAddress('Address unavailable');
        }
      } else {
        setGeocodedAddress(null);
      }
    };
    
    fetchAddress();
  }, [selectedVehicle]);

  // Fit bounds when data changes
  React.useEffect(() => {
    if (map && gpsData.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      gpsData.forEach(vehicle => {
        if (vehicle.lat && vehicle.lng) {
          bounds.extend({ lat: vehicle.lat, lng: vehicle.lng });
        }
      });
      map.fitBounds(bounds);
    }
  }, [map, gpsData]);

  const getVehicleIcon = (vehicleNumber: string) => {
    const setting = iconSettings.find(s => s.vehicleNumber === vehicleNumber);
    if (setting) return setting.iconUrl;
    return globalIconUrl || undefined; // Use global icon if set, otherwise default marker
  };

  const getVehicleOrder = (vehicleNumber: string) => {
    return orders.find(o => o.vehicleNumber?.replace(/\s/g, '').toUpperCase() === vehicleNumber.replace(/\s/g, '').toUpperCase());
  };

  const formatLastUpdate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr; // Return as is if invalid
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return dateStr;
    }
  };

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <div className="p-4 bg-red-50 rounded-full text-red-500">
          <AlertTriangle size={48} />
        </div>
        <h2 className="text-xl font-bold text-slate-800">Failed to load GPS data</h2>
        <p className="text-slate-500">{error}</p>
        <button onClick={refreshGPSData} className="px-6 py-2 bg-primary text-white rounded-xl font-bold">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tight">GPS Live Tracking</h2>
          <p className="text-slate-500 text-sm font-medium">Real-time vehicle monitoring via WheelsEye</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-xl border border-slate-100 shadow-sm">
            <div className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-500 animate-pulse' : 'bg-green-500'}`} />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              {loading ? 'Refreshing...' : 'Live'}
            </span>
          </div>
          <button 
            onClick={refreshGPSData}
            className="p-3 bg-white hover:bg-slate-50 text-slate-600 rounded-xl border border-slate-100 shadow-sm transition-all"
            title="Refresh Data"
          >
            <Navigation size={20} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Map Container */}
        <div className="lg:col-span-3 bg-white rounded-[2rem] shadow-xl border border-slate-100 overflow-hidden relative">
          {!apiKey && (
            <div className="absolute inset-0 z-10 bg-slate-900/10 backdrop-blur-[2px] flex items-center justify-center p-8 text-center">
              <div className="bg-white p-8 rounded-3xl shadow-2xl max-w-md space-y-4">
                <MapPin size={48} className="mx-auto text-primary" />
                <h3 className="text-xl font-bold text-slate-800 uppercase tracking-tight">Google Maps API Key Required</h3>
                <p className="text-slate-500 text-sm font-medium">Please configure your Google Maps API key in the settings to enable the map view.</p>
              </div>
            </div>
          )}
          
          {isLoaded ? (
            <GoogleMap
              mapContainerStyle={containerStyle}
              center={center}
              zoom={10}
              onLoad={onLoad}
              onUnmount={onUnmount}
              options={{
                styles: mapStyles,
                disableDefaultUI: false,
                zoomControl: true,
              }}
            >
              {gpsData.map((vehicle) => (
                <Marker
                  key={vehicle.vehicleNumber}
                  position={{ lat: vehicle.lat, lng: vehicle.lng }}
                  onClick={() => setSelectedVehicle(vehicle)}
                  icon={getVehicleIcon(vehicle.vehicleNumber) ? {
                    url: getVehicleIcon(vehicle.vehicleNumber)!,
                    scaledSize: new window.google.maps.Size(40, 40)
                  } : undefined}
                />
              ))}

              {selectedVehicle && (
                <InfoWindow
                  position={{ lat: selectedVehicle.lat, lng: selectedVehicle.lng }}
                  onCloseClick={() => setSelectedVehicle(null)}
                >
                  <div className="p-2 max-w-xs">
                    <h3 className="font-black text-slate-800 uppercase tracking-tight mb-2 border-b border-slate-100 pb-1">{selectedVehicle.vehicleNumber}</h3>
                    <div className="space-y-2 text-[10px] font-bold">
                      {getVehicleOrder(selectedVehicle.vehicleNumber) && (
                        <>
                          <div className="flex items-center gap-2 text-primary bg-primary/5 p-2 rounded-lg mb-2">
                            <Package size={12} />
                            <span>Loading: <span className="text-slate-900">{getVehicleOrder(selectedVehicle.vehicleNumber)?.material}</span></span>
                          </div>
                          <div className="flex items-center gap-2 text-slate-600">
                            <Factory size={12} className="text-primary" />
                            <span>Plant: <span className="text-slate-900">{getVehicleOrder(selectedVehicle.vehicleNumber)?.plant}</span></span>
                          </div>
                        </>
                      )}
                      <div className="flex items-center gap-2 text-slate-600">
                        <Activity size={12} className="text-primary" />
                        <span>Speed: <span className="text-slate-900">{selectedVehicle.speed} km/h</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Navigation size={12} className="text-primary" />
                        <span>Ignition: <span className="text-slate-900">{selectedVehicle.ignition ? 'ON' : 'OFF'}</span></span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-600">
                        <Clock size={12} className="text-primary" />
                        <span>Last Update: <span className="text-slate-900">{formatLastUpdate(selectedVehicle.lastUpdate)}</span></span>
                      </div>
                      <div className="flex items-start gap-2 text-slate-600">
                        <MapPin size={12} className="mt-0.5 flex-shrink-0 text-primary" />
                        <span className="leading-relaxed text-slate-900">{geocodedAddress || 'Location data unavailable'}</span>
                      </div>
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          ) : (
            <div className="w-full h-full bg-slate-50 flex items-center justify-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            </div>
          )}
        </div>

        {/* Vehicle List */}
        <div className="bg-white rounded-[2rem] shadow-xl border border-slate-100 flex flex-col overflow-hidden h-fit max-h-[calc(100vh-12rem)]">
          <div className="p-6 border-b border-slate-100">
            <h3 className="font-black text-slate-800 uppercase tracking-tight text-sm">Active Vehicles ({gpsData.length})</h3>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3 blue-scrollbar max-h-[520px]">
            {sortedGpsData.map(vehicle => (
              <button
                key={vehicle.vehicleNumber}
                onClick={() => {
                  setSelectedVehicle(vehicle);
                  if (map && vehicle.lat && vehicle.lng) {
                    map.panTo({ lat: vehicle.lat, lng: vehicle.lng });
                    map.setZoom(15);
                  }
                }}
                className={cn(
                  "w-full p-4 rounded-2xl border transition-all text-left group",
                  selectedVehicle?.vehicleNumber === vehicle.vehicleNumber
                    ? "bg-primary border-primary text-white shadow-lg shadow-primary/20"
                    : "bg-slate-50 border-slate-100 hover:border-primary/30 text-slate-600"
                )}
              >
                <div className="flex justify-between items-start mb-2">
                  <div className="flex flex-col">
                    <span className="font-black tracking-tight uppercase">{vehicle.vehicleNumber}</span>
                    {getVehicleOrder(vehicle.vehicleNumber) && (
                      <span className="text-[8px] font-black text-primary uppercase tracking-widest mt-0.5">
                        {getVehicleOrder(vehicle.vehicleNumber)?.plant} • {getVehicleOrder(vehicle.vehicleNumber)?.material}
                      </span>
                    )}
                    <span className={cn(
                      "text-[8px] font-bold uppercase mt-0.5",
                      selectedVehicle?.vehicleNumber === vehicle.vehicleNumber ? "text-white/60" : "text-slate-400"
                    )}>
                      Ignition: {vehicle.ignition ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <span className={cn(
                    "text-[10px] font-black px-2 py-0.5 rounded-full uppercase",
                    selectedVehicle?.vehicleNumber === vehicle.vehicleNumber
                      ? "bg-white/20 text-white"
                      : vehicle.speed > 0 ? "bg-green-100 text-green-600" : "bg-slate-200 text-slate-500"
                  )}>
                    {vehicle.speed > 0 ? 'Moving' : 'Idle'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[10px] font-bold opacity-80">
                  <div className="flex items-center gap-1">
                    <Activity size={10} />
                    {vehicle.speed} km/h
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock size={10} />
                    {formatLastUpdate(vehicle.lastUpdate)}
                  </div>
                </div>
              </button>
            ))}
            {gpsData.length === 0 && !loading && (
              <div className="py-12 text-center space-y-2">
                <Truck size={32} className="mx-auto text-slate-200" />
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">No vehicles found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
