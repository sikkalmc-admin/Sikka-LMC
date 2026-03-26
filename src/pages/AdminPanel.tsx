import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Factory,
  Truck,
  Building2,
  Briefcase,
  Download,
  Upload,
  X,
  ChevronLeft,
  ChevronRight,
  Filter,
  MoreVertical,
  Image as ImageIcon,
  AlertCircle,
  Map as MapIcon,
  Settings2,
  RefreshCcw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/utils';
import * as XLSX from 'xlsx';

import { useMasterData, MasterType } from '@/context/MasterDataContext';
import { useOrders } from '@/context/OrderContext';
import { useGateEntries } from '@/context/GateEntryContext';
import { useUsers } from '@/context/UserContext';
import { useAuth } from '@/context/AuthContext';
import { getActivePlants } from '@/services/getActivePlants';

const adminModules = [
  { id: 'plant', name: 'Plant', icon: Factory },
  { id: 'carrier', name: 'Carrier', icon: Truck },
  { id: 'vehicle', name: 'Vehicle', icon: Truck },
  { id: 'vendors', name: 'Vendor', icon: Briefcase },
  { id: 'customers', name: 'Customers', icon: Building2 },
];

export default function AdminPanel() {
  const { user } = useAuth();
  const { data, addItem, bulkAddItems, updateItem, deleteItem, resetToMockData: resetMasterData } = useMasterData();
  const { resetToMockData: resetOrders } = useOrders();
  const { resetToMockData: resetGateEntries } = useGateEntries();
  const { resetToMockData: resetUsers } = useUsers();
  const [activeModule, setActiveModule] = useState<MasterType>('plant');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [deleteConfirmation, setDeleteConfirmation] = useState<{ isOpen: boolean; itemId: string | null }>({
    isOpen: false,
    itemId: null
  });
  const [uploadSummary, setUploadSummary] = useState<{
    isOpen: boolean;
    total: number;
    success: number;
    failed: number;
    errors: { row: number; reason: string }[];
  } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // --- Form State ---
  const [formData, setFormData] = useState<any>({});

  const handleOpenAddModal = () => {
    const defaults: any = {};
    if (activeModule === 'plant' || activeModule === 'vendors' || activeModule === 'customers') {
      defaults.status = 'Active';
    }
    setFormData(defaults);
    setEditingItem(null);
    setIsModalOpen(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePost = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Uniqueness Validation
    if (activeModule === 'plant') {
      const isDuplicate = data.plant.some(p => 
        p.plant_id.toLowerCase() === formData.plant_id?.toLowerCase() && 
        (!editingItem || p.id !== editingItem.id)
      );
      if (isDuplicate) {
        alert('Plant ID already exists. Please use a unique Plant ID.');
        return;
      }
    }

    // Mandatory Field Validation
    if (activeModule === 'vehicle') {
      if (!formData.vehicleNumber || !formData.ownerName || !formData.fleetType) {
        return; // HTML5 required should handle this, but extra safety
      }
    }
    
    if (activeModule === 'vendors') {
      const status = formData.status || 'Active';
      if (!formData.transporterName || !status || !formData.mobile || !formData.route) {
        return;
      }
      formData.status = status;
    }
    
    if (activeModule === 'customers') {
      const status = formData.status || 'Active';
      if (!formData.name || !formData.plant || !formData.type || !status) {
        return;
      }
      formData.status = status;
    }
    
    if (editingItem) {
      updateItem(activeModule, { ...editingItem, ...formData });
    } else {
      const newItem = {
        ...formData,
        id: Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
      };
      addItem(activeModule, newItem);
    }
    
    closeModal();
  };

  const handleBulkUpload = () => {
    document.getElementById('bulk-upload-input')?.click();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data: any[] = XLSX.utils.sheet_to_json(ws);

        if (data.length === 0) {
          alert('The uploaded file is empty.');
          return;
        }

        const newItems: any[] = [];
        const errors: { row: number; reason: string }[] = [];
        let successCount = 0;
        let failedCount = 0;

        data.forEach((row, index) => {
          const rowIndex = index + 2; // +1 for header, +1 for 0-indexing
          let mappedItem: any = {
            id: Math.random().toString(36).substr(2, 9),
            createdAt: new Date().toISOString(),
          };
          let rowError = '';

          try {
            switch (activeModule) {
              case 'plant':
                mappedItem.plant_id = row['Plant ID'] || row['plant_id'];
                mappedItem.plant_name = row['Plant Name'] || row['plant_name'];
                mappedItem.location = row['Location'] || row['location'];
                mappedItem.status = row['Status'] || row['status'] || 'Active';
                if (!mappedItem.plant_id || !mappedItem.plant_name) rowError = 'Missing Plant ID or Name';
                break;
              case 'carrier':
                mappedItem.plant = row['Plant'] || row['plant'];
                mappedItem.carrierId = row['Carrier ID'] || row['carrierId'];
                mappedItem.name = row['Carrier Name'] || row['name'];
                mappedItem.gstin = row['GSTIN'] || row['gstin'];
                mappedItem.pan = row['PAN'] || row['pan'];
                mappedItem.stateName = row['State Name'] || row['stateName'];
                mappedItem.stateCode = row['State Code'] || row['stateCode'];
                mappedItem.mobile = row['Mobile'] || row['mobile'];
                mappedItem.email = row['Email'] || row['email'];
                mappedItem.website = row['Website'] || row['website'];
                mappedItem.address = row['Address'] || row['address'];
                if (!mappedItem.carrierId || !mappedItem.name) rowError = 'Missing Carrier ID or Name';
                break;
              case 'vehicle':
                mappedItem.vehicleNumber = row['Vehicle Number'] || row['vehicleNumber'];
                mappedItem.driverName = row['Driver Name'] || row['driverName'];
                mappedItem.driverMobile = row['Driver Mobile'] || row['driverMobile'];
                mappedItem.ownerName = row['Owner Name'] || row['ownerName'];
                mappedItem.fleetType = row['Fleet Type'] || row['fleetType'] || 'Contract';
                if (!mappedItem.vehicleNumber || !mappedItem.ownerName) rowError = 'Missing Vehicle Number or Owner Name';
                break;
              case 'vendors':
                mappedItem.transporterName = row['TRANSPORTER NAME'] || row['transporterName'];
                mappedItem.status = row['STATUS'] || row['status'] || 'Active';
                mappedItem.mobile = row['MOBILE'] || row['mobile'];
                mappedItem.route = row['ROUTE'] || row['route'];
                mappedItem.phone = row['PHONE'] || row['phone'];
                mappedItem.address = row['ADDRESS'] || row['address'];
                if (!mappedItem.transporterName || !mappedItem.route) rowError = 'Missing Transporter Name or Route';
                break;
              case 'customers':
                mappedItem.plant = row['Plant'] || row['plant'];
                mappedItem.name = row['Customer Name'] || row['name'];
                mappedItem.city = row['City'] || row['city'];
                mappedItem.postalCode = row['Postal Code'] || row['postalCode'];
                mappedItem.gstin = row['GSTIN'] || row['gstin'];
                mappedItem.type = row['Type'] || row['type'] || 'Consignor';
                mappedItem.status = row['Status'] || row['status'] || 'Active';
                mappedItem.address = row['Address'] || row['address'];
                if (!mappedItem.name || !mappedItem.plant) rowError = 'Missing Customer Name or Plant';
                break;
            }
          } catch (err) {
            rowError = 'Data mapping error';
          }

          if (rowError) {
            failedCount++;
            errors.push({ row: rowIndex, reason: rowError });
          } else {
            successCount++;
            newItems.push(mappedItem);
          }
        });

        if (newItems.length > 0) {
          bulkAddItems(activeModule, newItems);
        }

        setUploadSummary({
          isOpen: true,
          total: data.length,
          success: successCount,
          failed: failedCount,
          errors
        });

      } catch (err) {
        console.error('Error processing file:', err);
        alert('Error processing file. Please ensure it is a valid Excel or CSV file.');
      }
      // Reset input
      e.target.value = '';
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadTemplate = () => {
    let columns: string[] = [];
    switch (activeModule) {
      case 'plant': columns = ['Plant ID', 'Plant Name', 'Location', 'Status']; break;
      case 'carrier': columns = ['Plant', 'Carrier ID', 'Carrier Name', 'GSTIN', 'PAN', 'State Name', 'State Code', 'Mobile', 'Email', 'Website', 'Address']; break;
      case 'vehicle': columns = ['Vehicle Number', 'Driver Name', 'Driver Mobile', 'Owner Name', 'Fleet Type']; break;
      case 'vendors': columns = ['TRANSPORTER NAME', 'STATUS', 'MOBILE', 'ROUTE', 'PHONE', 'ADDRESS']; break;
      case 'customers': columns = ['Plant', 'Customer Name', 'City', 'Postal Code', 'GSTIN', 'Type', 'Status', 'Address']; break;
    }
    
    const csvContent = columns.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeModule}_template.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const handleEdit = (item: any) => {
    setEditingItem(item);
    setFormData(item);
    setIsModalOpen(true);
  };

  const confirmDelete = (id: string) => {
    setDeleteConfirmation({ isOpen: true, itemId: id });
  };

  const handleDelete = () => {
    if (deleteConfirmation.itemId) {
      deleteItem(activeModule, deleteConfirmation.itemId);
      setDeleteConfirmation({ isOpen: false, itemId: null });
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormData({});
    setEditingItem(null);
  };

  // --- Filtered & Paginated Data ---
  const filteredData = useMemo(() => {
    let moduleData = data[activeModule];
    
    // Apply Plant Tab filtering
    // Removed status filtering for plants as per user request
    if (activeModule === 'plant') {
      // No filtering by status
    }

    return moduleData.filter(item => 
      Object.values(item).some(val => 
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      )
    ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [data, activeModule, searchTerm]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);
  const paginatedData = filteredData.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const activePlants = useMemo(() => {
    const allActivePlants = getActivePlants(data.plant);
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return allActivePlants.map(p => p.plant_name);
    }
    return allActivePlants
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [data.plant, user]);

  const renderFormFields = () => {
    switch (activeModule) {
      case 'plant':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Plant ID</label>
              <input required name="plant_id" value={formData.plant_id || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. PL001" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Plant Name</label>
              <input required name="plant_name" value={formData.plant_name || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Enter plant name" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Location</label>
              <input required name="location" value={formData.location || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Enter location" />
            </div>
          </div>
        );
      case 'carrier':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Plant</label>
              <select required name="plant" value={formData.plant || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="">Select Plant</option>
                {activePlants.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Logo Upload</label>
              <input 
                type="file" 
                id="logo-upload" 
                className="hidden" 
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setFormData(prev => ({ ...prev, logo: reader.result as string }));
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
              <div 
                onClick={() => document.getElementById('logo-upload')?.click()}
                className="border-2 border-dashed border-slate-200 rounded-xl p-4 flex flex-col items-center justify-center gap-2 hover:border-primary/50 transition-colors cursor-pointer bg-slate-50 overflow-hidden min-h-[100px]"
              >
                {formData.logo ? (
                  <img src={formData.logo} alt="Logo" className="h-16 object-contain" />
                ) : (
                  <>
                    <ImageIcon className="text-slate-400" size={24} />
                    <span className="text-xs text-slate-500 font-medium">Click to upload logo</span>
                  </>
                )}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Carrier ID</label>
              <input required name="carrierId" value={formData.carrierId || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. CR001" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Carrier Name</label>
              <input required name="name" value={formData.name || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">GSTIN</label>
              <input required name="gstin" value={formData.gstin || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">PAN</label>
              <input required name="pan" value={formData.pan || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">State Name</label>
              <input required name="stateName" value={formData.stateName || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">State Code</label>
              <input required name="stateCode" value={formData.stateCode || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Mobile</label>
              <input required name="mobile" value={formData.mobile || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Email</label>
              <input required type="email" name="email" value={formData.email || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Website</label>
              <input name="website" value={formData.website || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. www.carrier.com" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Address</label>
              <textarea required name="address" value={formData.address || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none min-h-[80px]" />
            </div>
          </div>
        );
      case 'vehicle':
        return (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Vehicle Number</label>
              <input required name="vehicleNumber" value={formData.vehicleNumber || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. HR55AB1234" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Driver Name</label>
                <input required name="driverName" value={formData.driverName || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Driver Mobile</label>
                <input required name="driverMobile" value={formData.driverMobile || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Owner Name</label>
              <input required name="ownerName" value={formData.ownerName || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Fleet Type</label>
              <select required name="fleetType" value={formData.fleetType || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="">Select Fleet Type</option>
                <option value="Own Fleet">Own Fleet</option>
                <option value="Contract">Contract</option>
              </select>
            </div>
          </div>
        );
      case 'vendors':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Transporter Name *</label>
              <input required name="transporterName" value={formData.transporterName || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Enter transporter name" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Status *</label>
              <select required name="status" value={formData.status || 'Active'} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Mobile *</label>
              <input required name="mobile" value={formData.mobile || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="10-digit mobile" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Route *</label>
              <input required name="route" value={formData.route || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. Delhi-Mumbai" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Phone</label>
              <input name="phone" value={formData.phone || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Address</label>
              <textarea name="address" value={formData.address || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none min-h-[80px]" />
            </div>
          </div>
        );
      case 'customers':
        return (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Plant</label>
              <select required name="plant" value={formData.plant || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="">Select Plant</option>
                {activePlants.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Customer Name</label>
              <input required name="name" value={formData.name || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">City</label>
              <input required name="city" value={formData.city || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="Enter city" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Postal Code</label>
              <input required name="postalCode" value={formData.postalCode || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" placeholder="e.g. 361140" />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">GSTIN</label>
              <input required name="gstin" value={formData.gstin || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Customer Type</label>
              <select required name="type" value={formData.type || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="">Select Type</option>
                <option value="Consignor">Consignor</option>
                <option value="Consignee - Ship To Party">Consignee - Ship To Party</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Status</label>
              <select required name="status" value={formData.status || 'Active'} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white">
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Address</label>
              <textarea required name="address" value={formData.address || ''} onChange={handleInputChange} className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none min-h-[80px]" />
            </div>
          </div>
        );
    }
  };

  const renderTableHeaders = () => {
    switch (activeModule) {
      case 'plant':
        return (
          <>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant ID</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant Name</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Location</th>
          </>
        );
      case 'carrier':
        return (
          <>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Carrier ID</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Carrier Name</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">GSTIN / PAN</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Website</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact</th>
          </>
        );
      case 'vehicle':
        return (
          <>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle No</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Details</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fleet Type</th>
          </>
        );
      case 'vendors':
        return (
          <>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Transporter</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Route</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
          </>
        );
      case 'customers':
        return (
          <>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Customer Name</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">City</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Postal Code</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">GSTIN</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Type</th>
            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
          </>
        );
    }
  };

  const renderTableRow = (item: any) => {
    switch (activeModule) {
      case 'plant':
        return (
          <>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.plant_id}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.plant_name}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.location}</td>
          </>
        );
      case 'carrier':
        return (
          <>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.carrierId}</td>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.plant}</td>
            <td className="px-8 py-5">
              <div className="flex items-center gap-3">
                {item.logo && <img src={item.logo} alt="" className="w-8 h-8 rounded-lg object-contain bg-slate-50 border border-slate-100" />}
                <div>
                  <p className="text-sm font-bold text-slate-800">{item.name}</p>
                  <p className="text-xs text-slate-500 truncate max-w-[200px]">{item.address}</p>
                </div>
              </div>
            </td>
            <td className="px-8 py-5">
              <p className="text-sm text-slate-600">{item.gstin}</p>
              <p className="text-xs text-slate-400">{item.pan}</p>
            </td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.website}</td>
            <td className="px-8 py-5">
              <p className="text-sm text-slate-600">{item.mobile}</p>
              <p className="text-xs text-slate-400">{item.email}</p>
            </td>
          </>
        );
      case 'vehicle':
        return (
          <>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.vehicleNumber}</td>
            <td className="px-8 py-5">
              <p className="text-sm text-slate-600">{item.driverName}</p>
              <p className="text-xs text-slate-400">{item.driverMobile}</p>
            </td>
            <td className="px-8 py-5">
              <span className={cn(
                "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                item.fleetType === 'Own Fleet' ? "bg-blue-50 text-blue-600" : "bg-orange-50 text-orange-600"
              )}>
                {item.fleetType}
              </span>
            </td>
          </>
        );
      case 'vendors':
        return (
          <>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.transporterName}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.route}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.mobile}</td>
            <td className="px-8 py-5">
              <span className={cn(
                "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                item.status === 'Active' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
              )}>
                {item.status || 'Active'}
              </span>
            </td>
          </>
        );
      case 'customers':
        return (
          <>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.plant}</td>
            <td className="px-8 py-5 text-sm font-bold text-slate-800">{item.name}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.city}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.postalCode}</td>
            <td className="px-8 py-5 text-sm text-slate-600">{item.gstin}</td>
            <td className="px-8 py-5">
              <span className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                {item.type}
              </span>
            </td>
            <td className="px-8 py-5">
              <span className={cn(
                "px-2 py-1 rounded-lg text-[10px] font-bold uppercase",
                item.status === 'Active' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
              )}>
                {item.status || 'Active'}
              </span>
            </td>
          </>
        );
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* Top Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-sm">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-slate-800">Master Data Management</h2>
          <p className="text-sm text-slate-500">Configure and manage core logistics entities.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              resetMasterData();
              resetOrders();
              resetGateEntries();
              resetUsers();
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-200 text-sm font-bold text-red-600 hover:bg-red-50 transition-all"
          >
            <RefreshCcw size={18} /> Reset Demo Data
          </button>
          <button 
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all"
          >
            <Download size={18} /> Template
          </button>
          <button 
            onClick={handleBulkUpload}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all"
          >
            <Upload size={18} /> Bulk Upload
          </button>
          <input 
            type="file" 
            id="bulk-upload-input" 
            className="hidden" 
            accept=".xlsx, .xls, .csv"
            onChange={handleFileUpload}
          />
        </div>
      </div>

      {/* Module Selector - Horizontal Tabs */}
      <div className="flex items-center gap-1 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm overflow-x-auto no-scrollbar">
        {adminModules.map((module) => (
          <button
            key={module.id}
            onClick={() => {
              setActiveModule(module.id as MasterType);
              setCurrentPage(1);
            }}
            className={cn(
              "flex items-center gap-3 px-6 py-3 rounded-xl transition-all whitespace-nowrap font-bold text-sm",
              activeModule === module.id 
                ? "bg-primary text-white shadow-md shadow-primary/20" 
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
            )}
          >
            <module.icon size={18} />
            {module.name}
            <span className={cn(
              "ml-1 px-2 py-0.5 rounded-full text-[10px]",
              activeModule === module.id ? "bg-white/20 text-white" : "bg-slate-100 text-slate-400"
            )}>
              {data[module.id as MasterType].length}
            </span>
          </button>
        ))}
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <h3 className="text-2xl font-bold text-slate-800 capitalize">{activeModule} Master</h3>
            <p className="text-sm text-slate-500">Manage your {activeModule} records.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder={`Search ${activeModule}...`}
                className="pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary/20 w-64"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <button 
              onClick={handleOpenAddModal}
              className="bg-primary hover:bg-secondary text-white px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 transition-all shadow-lg shadow-primary/20"
            >
              <Plus size={18} /> Add New
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {activeModule !== 'customers' && (
                  <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">ID</th>
                )}
                {renderTableHeaders()}
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedData.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                  {activeModule !== 'customers' && (
                    <td className="px-8 py-5 text-sm font-bold text-slate-400">#{idx + 1 + (currentPage - 1) * itemsPerPage}</td>
                  )}
                  {renderTableRow(item)}
                  <td className="px-8 py-5 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(item)}
                        className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => confirmDelete(item.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {paginatedData.length === 0 && (
                <tr>
                  <td colSpan={12} className="px-8 py-12 text-center text-slate-400 italic">No records found matching your search.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500 font-medium">
            Showing {paginatedData.length} of {filteredData.length} records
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

      {/* Add Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    {editingItem ? <Edit2 size={24} /> : <Plus size={24} />}
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">{editingItem ? 'Edit' : 'Add New'} {activeModule}</h3>
                    <p className="text-sm text-slate-500">{editingItem ? 'Update the details of this record.' : 'Fill in the details to create a new record.'}</p>
                  </div>
                </div>
                <button 
                  onClick={closeModal}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handlePost} className="flex flex-col h-[70vh]">
                <div className="flex-1 overflow-y-auto p-8 blue-scrollbar">
                  {renderFormFields()}
                </div>

                <div className="p-8 border-t border-slate-100 bg-slate-50/50 flex items-center justify-end gap-4 shrink-0">
                  <button 
                    type="button"
                    onClick={closeModal}
                    className="px-8 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
                  >
                    CANCEL
                  </button>
                  <button 
                    type="submit"
                    className="px-10 py-3 rounded-xl bg-primary hover:bg-secondary text-white font-bold shadow-lg shadow-primary/20 transition-all"
                  >
                    {editingItem ? 'UPDATE' : 'POST'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteConfirmation.isOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirmation({ isOpen: false, itemId: null })}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-md bg-white rounded-[2rem] p-8 shadow-2xl text-center"
            >
              <div className="w-20 h-20 rounded-3xl bg-red-50 flex items-center justify-center text-red-500 mx-auto mb-6">
                <AlertCircle size={40} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Confirm Deletion</h3>
              <p className="text-slate-500 mb-8">
                Are you sure you want to delete this record? This action cannot be undone.
              </p>
              <div className="flex gap-4">
                <button 
                  onClick={() => setDeleteConfirmation({ isOpen: false, itemId: null })}
                  className="flex-1 px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-slate-100 transition-all"
                >
                  CANCEL
                </button>
                <button 
                  onClick={handleDelete}
                  className="flex-1 px-6 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold shadow-lg shadow-red-500/20 transition-all"
                >
                  DELETE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Upload Summary Modal */}
      <AnimatePresence>
        {uploadSummary?.isOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setUploadSummary(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-lg bg-white rounded-[2.5rem] overflow-hidden shadow-2xl"
            >
              <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <h3 className="text-xl font-bold text-slate-800">Upload Result Summary</h3>
                <button onClick={() => setUploadSummary(null)} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400">
                  <X size={24} />
                </button>
              </div>
              
              <div className="p-8 space-y-6 max-h-[60vh] overflow-y-auto blue-scrollbar">
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 rounded-2xl text-center">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total</p>
                    <p className="text-2xl font-black text-slate-800">{uploadSummary.total}</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-2xl text-center">
                    <p className="text-[10px] font-bold text-green-400 uppercase tracking-widest mb-1">Success</p>
                    <p className="text-2xl font-black text-green-600">{uploadSummary.success}</p>
                  </div>
                  <div className="p-4 bg-red-50 rounded-2xl text-center">
                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-widest mb-1">Failed</p>
                    <p className="text-2xl font-black text-red-600">{uploadSummary.failed}</p>
                  </div>
                </div>

                {uploadSummary.errors.length > 0 && (
                  <div className="space-y-3">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Error Details</p>
                    <div className="space-y-2">
                      {uploadSummary.errors.map((err, i) => (
                        <div key={i} className="flex items-start gap-3 p-3 bg-red-50/50 rounded-xl border border-red-100">
                          <AlertCircle size={16} className="text-red-500 mt-0.5 shrink-0" />
                          <div className="text-xs">
                            <span className="font-bold text-red-700">Row {err.row}:</span>
                            <span className="text-red-600 ml-2">{err.reason}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="p-8 border-t border-slate-100 bg-slate-50/50">
                <button 
                  onClick={() => setUploadSummary(null)}
                  className="w-full py-3 rounded-xl bg-slate-800 text-white font-bold hover:bg-slate-900 transition-all"
                >
                  CLOSE
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Panel Footer - GPS Links */}
      <div className="pt-8 border-t border-slate-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link 
            to="/app/gps-map"
            className="group bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-primary/30 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-3xl bg-slate-50 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                <MapIcon size={32} />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">GPS Live Map</h3>
                <p className="text-sm text-slate-500 font-medium">Real-time vehicle tracking and monitoring.</p>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-primary group-hover:bg-primary/5 transition-all">
              <ChevronRight size={24} />
            </div>
          </Link>

          <Link 
            to="/app/gps-settings"
            className="group bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-xl hover:border-primary/30 transition-all flex items-center justify-between"
          >
            <div className="flex items-center gap-6">
              <div className="w-16 h-16 rounded-3xl bg-slate-50 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-all shadow-inner">
                <Settings2 size={32} />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">GPS Settings</h3>
                <p className="text-sm text-slate-500 font-medium">Configure vehicle icons and API settings.</p>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:text-primary group-hover:bg-primary/5 transition-all">
              <ChevronRight size={24} />
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
