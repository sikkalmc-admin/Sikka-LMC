import React, { useState, useMemo } from 'react';
import { 
  Plus, 
  X, 
  CheckCircle2, 
  AlertCircle,
  Package,
  MapPin,
  Calendar,
  Building2,
  FileText,
  ChevronLeft,
  ChevronRight,
  Hash,
  Search,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate } from '@/utils';
import { useOrders } from '@/context/OrderContext';

import { useAuth } from '@/context/AuthContext';
import { useMasterData } from '@/context/MasterDataContext';
import { getActivePlants } from '@/services/getActivePlants';
import { UOM_OPTIONS } from '@/constants';

export default function CreateOrder() {
  const { user } = useAuth();
  const { orders, addOrder } = useOrders();
  const { data: masterData } = useMasterData();
  
  const activePlants = React.useMemo(() => {
    const allActivePlants = getActivePlants(masterData.plant);
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return allActivePlants.map(p => p.plant_name);
    }
    return allActivePlants
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [masterData.plant, user]);

  const [plant, setPlant] = useState('');

  // Initialize plant when activePlants is loaded
  React.useEffect(() => {
    if (activePlants.length > 0 && !plant) {
      setPlant(activePlants[0]);
    }
  }, [activePlants, plant]);
  const [saleOrder, setSaleOrder] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Filter customers by type AND plant AND status
  const consignors = React.useMemo(() => 
    masterData.customers.filter(c => c.type === 'Consignor' && c.plant === plant && c.status === 'Active'),
    [masterData.customers, plant]
  );
  
  const consignees = React.useMemo(() => 
    masterData.customers.filter(c => c.type === 'Consignee - Ship To Party' && c.plant === plant && c.status === 'Active'),
    [masterData.customers, plant]
  );

  const [consignor, setConsignor] = useState('');
  const [from, setFrom] = useState('');
  const [consignee, setConsignee] = useState('');
  const [shipToParty, setShipToParty] = useState('');
  const [destination, setDestination] = useState('');
  const [material, setMaterial] = useState('');
  const [quantity, setQuantity] = useState('');
  const [uom, setUom] = useState('MT');

  // Reset party-related fields when plant changes
  React.useEffect(() => {
    setConsignor(consignors[0]?.name || '');
    setFrom(consignors[0]?.city || '');
    setConsignee('');
    setShipToParty('');
    setDestination('');
  }, [plant, consignors]);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const itemsPerPage = 7;
  const [toast, setToast] = useState<{ show: boolean; message: string }>({ show: false, message: '' });

  // Auto-fetch From city when Consignor changes
  const handleConsignorChange = (name: string) => {
    setConsignor(name);
    const selected = consignors.find(c => c.name === name);
    if (selected) {
      setFrom(selected.city);
    }
  };

  // Auto-fetch Destination city when Consignee changes
  const handleConsigneeChange = (name: string) => {
    setConsignee(name);
    // If ship to party is not set, default it to consignee
    if (!shipToParty) {
      handleShipToPartyChange(name);
    }
  };

  // Auto-fetch Destination city when Ship To Party changes
  const handleShipToPartyChange = (name: string) => {
    setShipToParty(name);
    const selected = consignees.find(c => c.name === name);
    if (selected) {
      setDestination(selected.city);
    } else {
      setDestination('');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders
      .filter(order => {
        const searchStr = `${order.id} ${order.saleOrder} ${order.consignee} ${order.shipToParty} ${order.destination} ${order.vehicleNumber} ${order.status}`.toLowerCase();
        return searchStr.includes(searchTerm.toLowerCase());
      })
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime();
        const dateB = new Date(b.date).getTime();
        if (dateB !== dateA) return dateB - dateA;
        return (b.timestamp || b.id).localeCompare(a.timestamp || a.id);
      });
  }, [orders, searchTerm]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = filteredOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handleExportCSV = () => {
    const headers = [
      'Plant', 'Order ID', 'Sale Order', 'Consignee', 'Ship To Party', 
      'Destination', 'Order Qty', 'Dispatch Qty', 'Balance Qty', 
      'Vehicle Number', 'Driver Mobile', 'Fleet Type', 'Invoice Number', 
      'CN Number', 'Trip ID', 'Status'
    ];

    const csvRows = filteredOrders.map(order => [
      order.plant,
      order.id,
      order.saleOrder,
      order.consignee,
      order.shipToParty || '-',
      order.destination,
      `${order.quantity} ${order.uom}`,
      `${order.dispatchedQty || 0} ${order.uom}`,
      `${order.remainingQty} ${order.uom}`,
      order.vehicleNumber || '-',
      order.driverMobile || '-',
      order.fleetType || '-',
      order.invoices?.[0]?.invoiceNumber || '-',
      order.cnDetails?.cnNumber || '-',
      order.tripId || '-',
      order.status
    ].map(val => `"${val}"`).join(','));

    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `orders_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!saleOrder || !consignor || !consignee || !shipToParty || !destination || !material || !quantity || !from) {
      setError('Please fill all mandatory fields including Plant, Consignor, Consignee, and Ship To Party');
      return;
    }

    setIsPosting(true);

    // Simulate a small delay for responsiveness feel
    await new Promise(resolve => setTimeout(resolve, 600));

    const newOrder = addOrder({
      plant,
      saleOrder,
      date,
      consignor,
      from,
      consignee,
      shipToParty,
      destination,
      material,
      quantity: Number(quantity),
      uom,
    });

    setToast({
      show: true,
      message: `Order ${newOrder.id} has been successfully created`
    });

    // Auto-hide toast
    setTimeout(() => {
      setToast({ show: false, message: '' });
    }, 4000);
    
    // Reset form
    setSaleOrder('');
    setConsignee('');
    setShipToParty('');
    setDestination('');
    setMaterial('');
    setQuantity('');
    setIsPosting(false);
  };

  return (
    <div className="max-w-5xl mx-auto animate-in fade-in duration-500">
      <div className="bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-10 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-[1.5rem] bg-primary text-white flex items-center justify-center shadow-lg shadow-primary/20">
              <Package size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">Create New Order</h3>
              <p className="text-slate-500">Generate a new sale order and dispatch request.</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-10 space-y-10">
          {error && (
            <div className="bg-red-50 border border-red-100 text-red-600 p-4 rounded-2xl flex items-center gap-3 text-sm font-bold">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Section 1: Basic Info */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-4 bg-primary rounded-full" />
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Basic Information</h4>
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Plant *</label>
                <select className="input-field bg-slate-50" value={plant} onChange={(e) => setPlant(e.target.value)}>
                  <option value="">Select Plant</option>
                  {activePlants.map(p => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Sale Order *</label>
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="text" placeholder="SO-2026-XXXX" className="input-field pl-10 bg-slate-50" value={saleOrder} onChange={(e) => setSaleOrder(e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Order Date</label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="date" className="input-field pl-10 bg-slate-50" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
              </div>
            </div>

            {/* Section 2: Parties */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-4 bg-primary rounded-full" />
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Parties & Route</h4>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Consignor</label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <select 
                    className="input-field pl-10 bg-slate-50 appearance-none" 
                    value={consignor} 
                    onChange={(e) => handleConsignorChange(e.target.value)}
                  >
                    <option value="">Select Consignor</option>
                    {consignors.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">From *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="text" placeholder="Origin City" className="input-field pl-10 bg-slate-100" value={from} readOnly />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Consignee *</label>
                <select 
                  className="input-field bg-slate-50" 
                  value={consignee} 
                  onChange={(e) => handleConsigneeChange(e.target.value)}
                  required
                >
                  <option value="">Select Consignee</option>
                  {consignees.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Ship To Party *</label>
                <select 
                  className="input-field bg-slate-50" 
                  value={shipToParty} 
                  onChange={(e) => handleShipToPartyChange(e.target.value)}
                  required
                >
                  <option value="">Select Ship To Party</option>
                  {consignees.map(c => (
                    <option key={c.id} value={c.name}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Destination *</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input type="text" placeholder="City, State" className="input-field pl-10 bg-slate-100" value={destination} readOnly />
                </div>
              </div>
            </div>

            {/* Section 3: Material */}
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-4 bg-primary rounded-full" />
                <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Material Details</h4>
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Material *</label>
                <input type="text" placeholder="e.g. Steel, Food Grains" className="input-field bg-slate-50" value={material} onChange={(e) => setMaterial(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Quantity *</label>
                  <input type="number" placeholder="0.00" className="input-field bg-slate-50" value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">UOM</label>
                  <select className="input-field bg-slate-50" value={uom} onChange={(e) => setUom(e.target.value)}>
                    {UOM_OPTIONS.map(option => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Summary</p>
                  <p className="text-sm font-medium text-slate-700">
                    Dispatching <span className="text-primary font-bold">{quantity || '0'} {uom}</span> of <span className="text-primary font-bold">{material || 'Material'}</span> to <span className="text-primary font-bold">{destination || 'Destination'}</span>.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-10 border-t border-slate-100">
            <button 
              type="submit" 
              disabled={isPosting}
              className={cn(
                "flex-1 bg-primary hover:bg-secondary text-white py-4 rounded-2xl font-bold text-lg transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-3",
                isPosting && "opacity-70 cursor-not-allowed"
              )}
            >
              {isPosting ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  POSTING...
                </>
              ) : (
                'POST ORDER'
              )}
            </button>
            <button type="button" className="px-10 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-100 transition-all">
              CANCEL
            </button>
          </div>
        </form>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast.show && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] w-full max-w-md px-4"
          >
            <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between gap-4 border border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-green-500 flex items-center justify-center text-white">
                  <CheckCircle2 size={18} />
                </div>
                <p className="text-sm font-bold">{toast.message}</p>
              </div>
              <button 
                onClick={() => setToast({ show: false, message: '' })}
                className="p-1 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X size={18} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Recent Orders Table */}
      <div className="mt-12 bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-wrap items-center justify-between bg-slate-50/50 gap-6">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <FileText size={20} />
            </div>
            <h3 className="text-lg font-bold text-slate-800">Recently Created Orders</h3>
          </div>
          <div className="flex items-center gap-4 flex-1 max-w-2xl">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Search across all columns..." 
                className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <button 
              onClick={handleExportCSV}
              className="px-6 py-3 rounded-2xl bg-white border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-100 transition-all flex items-center gap-2 shadow-sm"
            >
              <Download size={18} />
              EXPORT EXCEL
            </button>
            <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Page {currentPage} of {totalPages || 1}</span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1500px]">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Order ID</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sale Order</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consignee</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Ship To Party</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Destination</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Order Qty</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Dispatch Qty-UOM</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Balance Qty-UOM</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Vehicle Number</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Driver Mobile</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Fleet Type</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Invoice Number</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">CN Number</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Trip ID</th>
                <th className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedOrders.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{order.plant}</td>
                  <td className="px-6 py-4 text-sm font-bold text-primary">{order.id}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{order.saleOrder}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-800">{order.consignee}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{order.shipToParty || '-'}</td>
                  <td className="px-6 py-4 text-sm font-medium text-slate-600">{order.destination}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800">{order.quantity} {order.uom}</td>
                  <td className="px-6 py-4 text-sm font-bold text-primary">{order.dispatchedQty || 0} {order.uom}</td>
                  <td className="px-6 py-4 text-sm font-bold text-orange-600">{order.remainingQty} {order.uom}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800">{order.vehicleNumber || '-'}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{order.driverMobile || '-'}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{order.fleetType || '-'}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {order.invoices && order.invoices.length > 0 ? order.invoices[0].invoiceNumber : '-'}
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{order.cnDetails?.cnNumber || '-'}</td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-800">{order.tripId || '-'}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                      order.status === 'Open Order' ? "bg-blue-50 text-blue-600" :
                      order.status === 'Loading' ? "bg-amber-50 text-amber-600" :
                      order.status === 'In-Transit' ? "bg-purple-50 text-purple-600" :
                      order.status === 'Closed' ? "bg-green-50 text-green-600" :
                      "bg-slate-50 text-slate-600"
                    )}>
                      {order.status}
                    </span>
                  </td>
                </tr>
              ))}
              {filteredOrders.length === 0 && (
                <tr>
                  <td colSpan={16} className="px-6 py-12 text-center text-slate-400 font-medium">No orders found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-6 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
              Showing {Math.min(filteredOrders.length, (currentPage - 1) * itemsPerPage + 1)} to {Math.min(filteredOrders.length, currentPage * itemsPerPage)} of {filteredOrders.length} entries
            </span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 mr-4">
              <span className="text-xs font-bold text-slate-400 uppercase">Jump to:</span>
              <select 
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold text-slate-600"
                value={currentPage}
                onChange={(e) => setCurrentPage(Number(e.target.value))}
              >
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <option key={page} value={page}>Page {page}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-1">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft size={18} />
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum;
                if (totalPages <= 5) pageNum = i + 1;
                else if (currentPage <= 3) pageNum = i + 1;
                else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                else pageNum = currentPage - 2 + i;

                return (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={cn(
                      "w-10 h-10 rounded-xl font-bold text-sm transition-all",
                      currentPage === pageNum 
                        ? "bg-primary text-white shadow-lg shadow-primary/20" 
                        : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    {pageNum}
                  </button>
                );
              })}
              <button 
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
