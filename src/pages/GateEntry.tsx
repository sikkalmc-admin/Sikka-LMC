import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Download, 
  Plus, 
  Trash2, 
  Edit2, 
  Clock, 
  Truck, 
  User, 
  Phone, 
  FileText,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Calendar,
  MapPin,
  ArrowRightLeft,
  Filter,
  X
} from 'lucide-react';
import { cn, formatVehicleNumber, validateVehicleNumber, formatDateTime } from '@/utils';
import { GateEntry, Order } from '@/types';
import { useGateEntries } from '@/context/GateEntryContext';
import { useOrders } from '@/context/OrderContext';
import { useMasterData } from '@/context/MasterDataContext';
import { useAuth } from '@/context/AuthContext';
import { getActivePlants } from '@/services/getActivePlants';
import { UOM_OPTIONS } from '@/constants';

export default function GateEntryPage() {
  const { user } = useAuth();
  const { entries, addEntry, updateEntry, deleteEntry, currentTime } = useGateEntries();
  const { orders, updateOrder } = useOrders();
  const { data: masterData } = useMasterData();
  
  const activePlants = useMemo(() => {
    const allActivePlants = getActivePlants(masterData.plant);
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return allActivePlants.map(p => p.plant_name);
    }
    return allActivePlants
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [masterData.plant, user]);

  const [activeTab, setActiveTab] = useState<'IN' | 'OUT' | 'UPCOMING' | 'REGISTER'>('IN');
  const [searchTerm, setSearchTerm] = useState('');
  const [plantFilter, setPlantFilter] = useState('All Plants');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // --- Modal States ---
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<GateEntry | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<GateEntry>>({});

  // --- Gate IN Form States ---
  const [inPlant, setInPlant] = useState('');
  const [inVehicleNumber, setInVehicleNumber] = useState('');
  const [inDriverName, setInDriverName] = useState('');
  const [inDriverMobile, setInDriverMobile] = useState('');
  const [inDlNumber, setInDlNumber] = useState('');
  const [inPurpose, setInPurpose] = useState<'Loading' | 'Unloading'>('Loading');
  const [inConsignor, setInConsignor] = useState('');
  const [inFromLocation, setInFromLocation] = useState('');
  const [inCnNumber, setInCnNumber] = useState('');
  const [inInvoice, setInInvoice] = useState('');
  const [inMaterial, setInMaterial] = useState('');
  const [inQty, setInQty] = useState('');
  const [inUom, setInUom] = useState('MT');
  const [inTripId, setInTripId] = useState('');
  const [inRoute, setInRoute] = useState('');

  // --- Gate OUT Form States ---
  const [outPlant, setOutPlant] = useState('');
  const [outVehicleId, setOutVehicleId] = useState('');
  const [outType, setOutType] = useState('');

  // Initialize plants when activePlants is loaded
  useEffect(() => {
    if (activePlants.length > 0) {
      if (!inPlant) setInPlant(activePlants[0]);
      if (!outPlant) setOutPlant(activePlants[0]);
    }
  }, [activePlants, inPlant, outPlant]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const checkVehicleInStatus = (vehicleNumber: string, plant: string) => {
    const formattedNumber = formatVehicleNumber(vehicleNumber);
    const existingEntry = entries.find(e => e.vehicleNumber === formattedNumber && e.status === 'INSIDE');
    
    if (existingEntry) {
      if (existingEntry.plant === plant) {
        return "Vehicle already inside this plant. Please mark OUT before re-entry.";
      } else {
        return "Vehicle already inside another plant.";
      }
    }
    return null;
  };

  const handleVehicleIn = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!validateVehicleNumber(inVehicleNumber)) {
      setError('Invalid Vehicle Number format (e.g. DL01LAC3210)');
      return;
    }

    if (!inVehicleNumber || !inPurpose) {
      setError('Vehicle Number and Purpose are mandatory');
      return;
    }

    // Validation for Single Active Plant Entry and Duplicate Entry
    const statusError = checkVehicleInStatus(inVehicleNumber, inPlant);
    if (statusError) {
      setError(statusError);
      return;
    }

    const newEntry: GateEntry = {
      id: Math.random().toString(36).substr(2, 9),
      plant: inPlant,
      vehicleNumber: formatVehicleNumber(inVehicleNumber),
      driverName: inDriverName,
      driverMobile: inDriverMobile,
      dlNumber: inDlNumber,
      purpose: inPurpose,
      entryTime: currentTime,
      status: 'INSIDE',
      tripId: inTripId || undefined,
      route: inRoute || undefined,
      consignor: inPurpose === 'Unloading' ? inConsignor : undefined,
      fromLocation: inPurpose === 'Unloading' ? inFromLocation : undefined,
      cnNumber: inPurpose === 'Unloading' ? inCnNumber : undefined,
      invoice: inPurpose === 'Unloading' ? inInvoice : undefined,
      material: inPurpose === 'Unloading' ? inMaterial : undefined,
      quantity: inPurpose === 'Unloading' ? Number(inQty) : undefined,
      uom: inPurpose === 'Unloading' ? inUom : undefined,
    };

    // If it was an upcoming entry, remove it
    const upcomingEntry = entries.find(e => e.vehicleNumber === formatVehicleNumber(inVehicleNumber) && e.status === 'UPCOMING');
    if (upcomingEntry) {
      deleteEntry(upcomingEntry.id);
    }

    addEntry(newEntry);
    setSuccess('Vehicle Checked IN Successfully!');
    setActiveTab('UPCOMING');
    
    // Reset form
    setInVehicleNumber('');
    setInDriverName('');
    setInDriverMobile('');
    setInDlNumber('');
    setInPurpose('Loading');
    setInConsignor('');
    setInFromLocation('');
    setInCnNumber('');
    setInInvoice('');
    setInMaterial('');
    setInQty('');
    setInTripId('');
    setInRoute('');
  };

  const handleVehicleOut = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!outVehicleId || !outType) {
      setError('Please select a vehicle and out type');
      return;
    }

    const entryToUpdate = entries.find(e => e.id === outVehicleId);
    if (!entryToUpdate) return;

    // Calculate stay hours (mock calculation)
    const inTime = new Date(entryToUpdate.entryTime.replace(/-/g, ' ')).getTime();
    const outTime = new Date().getTime();
    const diffMs = outTime - inTime;
    const totalMinutes = Math.floor(Math.max(0, diffMs) / (1000 * 60));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    const stayHours = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

    updateEntry(outVehicleId, {
      status: 'OUT',
      exitTime: currentTime,
      outType: outType as any,
      stayHours
    });

    // Sync with Trip Board: If Loaded, move to In-Transit
    if (outType === 'Loaded' && entryToUpdate.tripId) {
      const order = orders.find(o => o.id === entryToUpdate.tripId);
      if (order) {
        updateOrder({ ...order, status: 'In-Transit' });
      }
    }

    setSuccess('Vehicle Checked OUT Successfully!');
    setOutVehicleId('');
    setOutType('');
  };

  const vehiclesInPlant = useMemo(() => {
    return entries.filter(e => e.status === 'INSIDE' && e.plant === outPlant);
  }, [entries, outPlant]);

  const selectedVehicleForOut = useMemo(() => {
    return entries.find(e => e.id === outVehicleId);
  }, [entries, outVehicleId]);

  const handleUpcomingVehicleIn = (entry: GateEntry) => {
    setError('');
    setSuccess('');

    // Validation for Single Active Plant Entry and Duplicate Entry
    const statusError = checkVehicleInStatus(entry.vehicleNumber, entry.plant);
    if (statusError) {
      setError(statusError);
      return;
    }

    const newEntry: GateEntry = {
      ...entry,
      id: Math.random().toString(36).substr(2, 9),
      status: 'INSIDE',
      entryTime: currentTime,
      purpose: 'Loading' // Default for upcoming from trip board
    };

    // Remove from upcoming
    deleteEntry(entry.id);
    // Add as inside
    addEntry(newEntry);
    
    setSuccess(`Vehicle ${entry.vehicleNumber} marked as INSIDE at ${entry.plant}`);
    // Tab will refresh automatically as entries change
  };

  const handleEditClick = (entry: GateEntry) => {
    setSelectedEntry(entry);
    setEditFormData({ ...entry });
    setShowEditModal(true);
  };

  const handleDeleteClick = (entry: GateEntry) => {
    setSelectedEntry(entry);
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = () => {
    if (selectedEntry) {
      deleteEntry(selectedEntry.id);
      setShowDeleteModal(false);
      setSelectedEntry(null);
      setSuccess('Entry deleted successfully');
    }
  };

  const handleUpdateEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEntry && editFormData) {
      updateEntry(selectedEntry.id, editFormData);
      setShowEditModal(false);
      setSelectedEntry(null);
      setSuccess('Entry updated successfully');
    }
  };

  const upcomingEntries = useMemo(() => {
    return entries.filter(e => e.status === 'UPCOMING');
  }, [entries]);

  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchesSearch = Object.values(e).some(val => 
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      );
      const isFromActivePlant = activePlants.includes(e.plant);
      const matchesPlant = plantFilter === 'All Plants' ? isFromActivePlant : e.plant === plantFilter;
      
      // Date filtering
      let matchesDate = true;
      if (fromDate) {
        matchesDate = matchesDate && new Date(e.entryTime) >= new Date(fromDate);
      }
      if (toDate) {
        const toDateObj = new Date(toDate);
        toDateObj.setHours(23, 59, 59, 999);
        matchesDate = matchesDate && new Date(e.entryTime) <= toDateObj;
      }

      return matchesSearch && matchesPlant && matchesDate;
    });
  }, [entries, searchTerm, plantFilter, activePlants, fromDate, toDate]);

  const totalPages = Math.ceil(filteredEntries.length / itemsPerPage);
  const paginatedEntries = filteredEntries.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleExportCSV = () => {
    const headers = [
      'Plant', 'Vehicle Number', 'Driver Name', 'Driver Mobile', 'DL Number', 
      'IN Date Time', 'Purpose', 'OUT Date Time', 'Stay Hours', 'Out Type', 
      'Consignor', 'From', 'Consignee', 'Ship To Party', 'Invoice', 
      'CN Number', 'Material', 'Qty', 'UOM'
    ];
    
    const csvRows = filteredEntries.map(e => [
      e.plant, e.vehicleNumber, e.driverName, e.driverMobile, e.dlNumber,
      e.entryTime, e.purpose, e.exitTime || '-', e.stayHours || '-', e.outType || '-',
      e.consignor || '-', e.fromLocation || '-', e.consignee || '-', e.shipToParty || '-',
      e.invoice || '-', e.cnNumber || '-', e.material || '-', e.quantity || '-', e.uom || '-'
    ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(','));

    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `gate_register_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-8 overflow-x-auto no-scrollbar">
        {[
          { id: 'IN', label: 'Gate IN' },
          { id: 'OUT', label: 'Gate OUT' },
          { id: 'UPCOMING', label: 'UPCOMING' },
          { id: 'REGISTER', label: 'Gate Register' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id as any);
              setError('');
              setSuccess('');
            }}
            className={cn(
              "pb-4 text-sm font-bold uppercase tracking-widest transition-all relative whitespace-nowrap",
              activeTab === tab.id ? "text-primary" : "text-slate-400 hover:text-slate-600"
            )}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.div layoutId="activeTab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px]">
        {/* Alerts */}
        {(error || success) && (
          <div className="p-6 pb-0">
            {error && (
              <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-xl flex items-center gap-3 text-sm animate-in slide-in-from-top-2">
                <AlertCircle size={18} /> {error}
              </div>
            )}
            {success && (
              <div className="bg-green-50 border border-green-100 text-green-600 p-4 rounded-xl flex items-center gap-3 text-sm animate-in slide-in-from-top-2">
                <CheckCircle2 size={18} /> {success}
              </div>
            )}
          </div>
        )}

        {/* Gate IN Tab */}
        {activeTab === 'IN' && (
          <div className="p-8 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-green-50 text-green-600 flex items-center justify-center">
                  <Truck size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Vehicle Entry (Gate IN)</h3>
                  <p className="text-sm text-slate-500">Register a new vehicle arrival at the plant.</p>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Entry Time</p>
                <p className="text-sm font-bold text-primary">{currentTime}</p>
              </div>
            </div>

            <form onSubmit={handleVehicleIn} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Plant *</label>
                  <select className="input-field bg-slate-50" value={inPlant} onChange={(e) => setInPlant(e.target.value)}>
                    {activePlants.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Vehicle Number *</label>
                  <input 
                    type="text" 
                    placeholder="e.g. DL01LAC3210"
                    className="input-field bg-slate-50"
                    value={inVehicleNumber}
                    onChange={(e) => setInVehicleNumber(formatVehicleNumber(e.target.value))}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Driver Name</label>
                  <input type="text" placeholder="Enter driver name" className="input-field bg-slate-50" value={inDriverName} onChange={(e) => setInDriverName(e.target.value)} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Driver Mobile</label>
                  <input type="tel" placeholder="10-digit mobile number" className="input-field bg-slate-50" value={inDriverMobile} onChange={(e) => setInDriverMobile(e.target.value)} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">DL Number</label>
                  <input type="text" placeholder="Driving License Number" className="input-field bg-slate-50" value={inDlNumber} onChange={(e) => setInDlNumber(e.target.value)} />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Purpose *</label>
                  <select className="input-field bg-slate-50" value={inPurpose} onChange={(e) => setInPurpose(e.target.value as any)}>
                    <option value="Loading">Loading</option>
                    <option value="Unloading">Unloading</option>
                  </select>
                </div>
              </div>

              {inPurpose === 'Unloading' && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="pt-6 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6"
                >
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Consignor Name</label>
                    <input type="text" className="input-field bg-slate-50" value={inConsignor} onChange={(e) => setInConsignor(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">From Location</label>
                    <input type="text" className="input-field bg-slate-50" value={inFromLocation} onChange={(e) => setInFromLocation(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">CN Number</label>
                    <input type="text" className="input-field bg-slate-50" value={inCnNumber} onChange={(e) => setInCnNumber(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Invoice</label>
                    <input type="text" className="input-field bg-slate-50" value={inInvoice} onChange={(e) => setInInvoice(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Material</label>
                    <input type="text" className="input-field bg-slate-50" value={inMaterial} onChange={(e) => setInMaterial(e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase ml-1">Quantity</label>
                      <input type="number" className="input-field bg-slate-50" value={inQty} onChange={(e) => setInQty(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase ml-1">UOM</label>
                      <select className="input-field bg-slate-50" value={inUom} onChange={(e) => setInUom(e.target.value)}>
                        {UOM_OPTIONS.map(option => (
                          <option key={option} value={option}>{option}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="flex gap-4 pt-6">
                <button type="submit" className="flex-1 bg-primary hover:bg-secondary text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-primary/20">
                  VEHICLE IN
                </button>
                <button type="button" className="px-8 py-4 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all">
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Gate OUT Tab */}
        {activeTab === 'OUT' && (
          <div className="p-8 max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ArrowRightLeft size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Vehicle Exit (Gate OUT)</h3>
                  <p className="text-sm text-slate-500">Record vehicle departure from the plant.</p>
                </div>
              </div>
              <div className="bg-slate-50 px-4 py-2 rounded-xl border border-slate-200 text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Exit Time</p>
                <p className="text-sm font-bold text-primary">{currentTime}</p>
              </div>
            </div>

            <form onSubmit={handleVehicleOut} className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Plant *</label>
                  <select className="input-field bg-slate-50" value={outPlant} onChange={(e) => { setOutPlant(e.target.value); setOutVehicleId(''); }}>
                    {activePlants.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase ml-1">Vehicle Number *</label>
                  <select 
                    className="input-field bg-slate-50" 
                    value={outVehicleId} 
                    onChange={(e) => { setOutVehicleId(e.target.value); setOutType(''); }}
                  >
                    <option value="">Select Vehicle (Currently IN)</option>
                    {vehiclesInPlant.map(v => (
                      <option key={v.id} value={v.id}>{v.vehicleNumber} ({v.purpose})</option>
                    ))}
                  </select>
                </div>

                {selectedVehicleForOut && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Out Type *</label>
                    <select className="input-field bg-slate-50" value={outType} onChange={(e) => setOutType(e.target.value)}>
                      <option value="">Select Out Type</option>
                      {selectedVehicleForOut.purpose === 'Loading' ? (
                        <>
                          <option value="Loaded">Loaded</option>
                          <option value="Empty">Empty</option>
                        </>
                      ) : (
                        <>
                          <option value="Unloaded">Unloaded</option>
                          <option value="Not Unload">Not Unload</option>
                        </>
                      )}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex gap-4 pt-6">
                <button type="submit" className="flex-1 bg-primary hover:bg-secondary text-white py-4 rounded-xl font-bold transition-all shadow-lg shadow-primary/20">
                  VEHICLE OUT
                </button>
                <button type="button" className="px-8 py-4 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all">
                  CANCEL
                </button>
              </div>
            </form>
          </div>
        )}

        {/* UPCOMING Tab */}
        {activeTab === 'UPCOMING' && (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-800">Upcoming Vehicles</h3>
              <p className="text-sm text-slate-500">Vehicles assigned from Trip Board but not yet entered.</p>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Number</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Mobile</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Route</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Qty</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcomingEntries.length > 0 ? upcomingEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 text-sm font-medium text-slate-600">{entry.plant}</td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 rounded bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                          {entry.vehicleNumber}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-slate-600">{entry.driverMobile}</td>
                      <td className="px-6 py-4 text-sm text-slate-600">{entry.route || '-'}</td>
                      <td className="px-6 py-4 text-sm font-bold text-slate-800">{entry.assignedQty || '-'}</td>
                      <td className="px-6 py-4">
                        <button 
                          onClick={() => handleUpcomingVehicleIn(entry)}
                          className="bg-primary hover:bg-secondary text-white px-4 py-2 rounded-lg text-xs font-bold transition-all shadow-md shadow-primary/10"
                        >
                          Vehicle IN
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center text-slate-400 italic">No upcoming vehicles scheduled.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Gate Register Tab */}
        {activeTab === 'REGISTER' && (
          <div className="flex flex-col h-full">
            <div className="p-6 border-b border-slate-100 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 flex-1">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Global Search..."
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary/20"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <select 
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none"
                  value={plantFilter}
                  onChange={(e) => setPlantFilter(e.target.value)}
                >
                  <option>All Plants</option>
                  {activePlants.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>

                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">From</span>
                  <input 
                    type="date" 
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">To</span>
                  <input 
                    type="date" 
                    className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>

                {(fromDate || toDate) && (
                  <button 
                    onClick={() => { setFromDate(''); setToDate(''); }}
                    className="text-[10px] font-bold text-red-500 uppercase tracking-widest hover:text-red-600"
                  >
                    Clear Dates
                  </button>
                )}
              </div>
              <button 
                onClick={handleExportCSV}
                className="flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-2 rounded-lg text-sm font-bold hover:bg-emerald-100 transition-all"
              >
                <Download size={18} /> Export to Excel
              </button>
            </div>

            <div className="flex-1 overflow-auto relative blue-scrollbar">
              <table className="w-full text-left border-collapse min-w-[2500px]">
                <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Number</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Name</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Mobile</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">DL Number</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">IN Date Time</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Purpose</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">OUT Date Time</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Stay Hours</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Out Type</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consignor</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">From</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consignee</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ship To Party</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Invoice</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">CN Number</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Material</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Qty + UOM</th>
                    <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky right-0 bg-slate-50 z-10">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedEntries.map((entry) => {
                    const order = entry.tripId ? orders.find(o => o.id === entry.tripId) : null;
                    
                    // Logic for conditional data fetching
                    const displayData = {
                      consignor: entry.outType === 'Loaded' ? order?.consignor : entry.consignor,
                      from: entry.outType === 'Loaded' ? order?.from : entry.fromLocation,
                      consignee: entry.outType === 'Loaded' ? order?.consignee : entry.consignee,
                      shipToParty: entry.outType === 'Loaded' ? order?.shipToParty : entry.shipToParty,
                      invoice: entry.outType === 'Loaded' ? (order?.invoices?.[0]?.invoiceNumber || '-') : entry.invoice,
                      cnNumber: entry.outType === 'Loaded' ? (order?.cnDetails?.cnNumber || '-') : entry.cnNumber,
                      material: entry.outType === 'Loaded' ? order?.material : entry.material,
                      quantity: entry.outType === 'Loaded' ? order?.quantity : entry.quantity,
                      uom: entry.outType === 'Loaded' ? order?.uom : entry.uom
                    };

                    return (
                      <tr key={entry.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-slate-600">{entry.plant}</td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 rounded bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800">
                            {entry.vehicleNumber}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-800">{entry.driverName}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{entry.driverMobile}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{entry.dlNumber}</td>
                        <td className="px-6 py-4 text-sm text-slate-500">{entry.entryTime}</td>
                        <td className="px-6 py-4">
                          <span className={cn(
                            "px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                            entry.purpose === 'Loading' ? "bg-blue-50 text-blue-600" : "bg-purple-50 text-purple-600"
                          )}>
                            {entry.purpose}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-500">{entry.exitTime || '-'}</td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-600">{entry.stayHours ? `${entry.stayHours} Hour` : '-'}</td>
                        <td className="px-6 py-4">
                          {entry.outType ? (
                            <span className="px-2 py-1 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black uppercase tracking-widest">
                              {entry.outType}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.consignor || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.from || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.consignee || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.shipToParty || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.invoice || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.cnNumber || '-'}</td>
                        <td className="px-6 py-4 text-sm text-slate-600">{displayData.material || '-'}</td>
                        <td className="px-6 py-4 text-sm font-bold text-slate-800">
                          {displayData.quantity ? `${displayData.quantity} ${displayData.uom}` : '-'}
                        </td>
                        <td className="px-6 py-4 sticky right-0 bg-white z-10 shadow-[-4px_0_10px_rgba(0,0,0,0.02)]">
                          <div className="flex items-center gap-2">
                            {user?.role === 'Admin' ? (
                              <>
                                <button 
                                  onClick={() => handleEditClick(entry)}
                                  className="p-2 text-slate-400 hover:text-primary transition-colors"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button 
                                  onClick={() => handleDeleteClick(entry)}
                                  className="p-2 text-slate-400 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">View Only</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-50/50">
              <p className="text-xs text-slate-500 font-medium">
                Showing {(currentPage - 1) * itemsPerPage + 1} to {Math.min(currentPage * itemsPerPage, filteredEntries.length)} of {filteredEntries.length} entries
              </p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">Page</span>
                  <select 
                    value={currentPage} 
                    onChange={(e) => setCurrentPage(Number(e.target.value))}
                    className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none"
                  >
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <option key={page} value={page}>{page}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => p - 1)}
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-primary disabled:opacity-50 transition-all"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    disabled={currentPage === totalPages || totalPages === 0}
                    onClick={() => setCurrentPage(p => p + 1)}
                    className="p-2 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-primary disabled:opacity-50 transition-all"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {showDeleteModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowDeleteModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] shadow-2xl overflow-hidden p-8"
            >
              <div className="flex flex-col items-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                  <AlertCircle size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Confirm Deletion</h3>
                  <p className="text-sm text-slate-500 mt-2">
                    Are you sure you want to delete the entry for vehicle <span className="font-bold text-slate-800">{selectedEntry?.vehicleNumber}</span>? This action cannot be undone.
                  </p>
                </div>
                <div className="flex w-full gap-4 pt-4">
                  <button 
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
                  >
                    CANCEL
                  </button>
                  <button 
                    onClick={handleConfirmDelete}
                    className="flex-1 px-6 py-3 rounded-xl bg-red-600 text-white font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-200"
                  >
                    DELETE
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Entry Modal */}
      <AnimatePresence>
        {showEditModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowEditModal(false)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <Edit2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Edit Gate Entry</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vehicle: {selectedEntry?.vehicleNumber}</p>
                  </div>
                </div>
                <button onClick={() => setShowEditModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleUpdateEntry} className="flex-1 overflow-auto p-8 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Driver Name</label>
                    <input 
                      type="text" 
                      className="input-field bg-slate-50" 
                      value={editFormData.driverName || ''} 
                      onChange={(e) => setEditFormData({ ...editFormData, driverName: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Driver Mobile</label>
                    <input 
                      type="tel" 
                      className="input-field bg-slate-50" 
                      value={editFormData.driverMobile || ''} 
                      onChange={(e) => setEditFormData({ ...editFormData, driverMobile: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">DL Number</label>
                    <input 
                      type="text" 
                      className="input-field bg-slate-50" 
                      value={editFormData.dlNumber || ''} 
                      onChange={(e) => setEditFormData({ ...editFormData, dlNumber: e.target.value })} 
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Purpose</label>
                    <select 
                      className="input-field bg-slate-50" 
                      value={editFormData.purpose} 
                      onChange={(e) => setEditFormData({ ...editFormData, purpose: e.target.value as any })}
                    >
                      <option value="Loading">Loading</option>
                      <option value="Unloading">Unloading</option>
                    </select>
                  </div>
                </div>

                <div className="pt-6 border-t border-slate-100">
                  <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-4">Cargo Details</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Material</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.material || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, material: e.target.value })} 
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Quantity</label>
                        <input 
                          type="number" 
                          className="input-field bg-slate-50" 
                          value={editFormData.quantity || ''} 
                          onChange={(e) => setEditFormData({ ...editFormData, quantity: Number(e.target.value) })} 
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">UOM</label>
                        <select 
                          className="input-field bg-slate-50" 
                          value={editFormData.uom || 'MT'} 
                          onChange={(e) => setEditFormData({ ...editFormData, uom: e.target.value })}
                        >
                          {UOM_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Consignor</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.consignor || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, consignor: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">From Location</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.fromLocation || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, fromLocation: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Consignee</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.consignee || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, consignee: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Ship To Party</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.shipToParty || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, shipToParty: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Invoice</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.invoice || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, invoice: e.target.value })} 
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">CN Number</label>
                      <input 
                        type="text" 
                        className="input-field bg-slate-50" 
                        value={editFormData.cnNumber || ''} 
                        onChange={(e) => setEditFormData({ ...editFormData, cnNumber: e.target.value })} 
                      />
                    </div>
                  </div>
                </div>
              </form>

              <div className="p-8 border-t border-slate-100 bg-slate-50 flex gap-4">
                <button 
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="flex-1 px-6 py-4 rounded-xl font-bold text-slate-500 hover:bg-slate-200 transition-all"
                >
                  CANCEL
                </button>
                <button 
                  onClick={handleUpdateEntry}
                  className="flex-1 px-6 py-4 rounded-xl bg-primary text-white font-bold hover:bg-secondary transition-all shadow-lg shadow-primary/20"
                >
                  SAVE CHANGES
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
