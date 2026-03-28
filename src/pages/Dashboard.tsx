import React, { useState, useEffect, useMemo } from 'react';
import { 
  TrendingUp, 
  Truck, 
  Package, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  Layers,
  X,
  Maximize2,
  ExternalLink
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { formatDate, cn } from '@/utils';
import { isAfter, parse, format, subDays } from 'date-fns';
import { useOrders } from '@/context/OrderContext';
import { useGateEntries } from '@/context/GateEntryContext';
import { motion, AnimatePresence } from 'motion/react';
import { Order, GateEntry } from '@/types';

import { useMasterData } from '@/context/MasterDataContext';
import { useAuth } from '@/context/AuthContext';
import { getActivePlants } from '@/services/getActivePlants';
import { FileText } from 'lucide-react';

const DASHBOARD_TABLE_HEADERS: Record<string, string[]> = {
  open: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Order Qty-UOM', 'Dispatched Qty-UOM', 'Remaining Qty-UOM'],
  indent: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM'],
  loading: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM'],
  transit: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM', 'Invoice', 'CN Number'],
  pod: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM', 'Invoice', 'CN Number'],
  closed: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM', 'Invoice', 'CN Number'],
  cancelled: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Order Qty-UOM', 'Status'],
  available: ['Plant', 'Vehicle Number', 'Driver Name', 'Driver Mobile', 'Purpose', 'In Date Time', 'Stay Hour'],
  fleet: ['Plant', 'Consignor', 'From', 'Ship to Party', 'Vehicle Number', 'Fleet Type', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM', 'Invoice', 'CN Number', 'Transporter Name'],
  total: ['Plant', 'Consignor', 'From', 'Consignee', 'Ship to Party', 'Vehicle Number', 'Driver Mobile', 'Vehicle Owner Mobile', 'Dispatched Qty-UOM', 'Invoice', 'CN Number']
};

export default function Dashboard() {
  const { user } = useAuth();
  const { orders } = useOrders();
  const { entries } = useGateEntries();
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

  const [plant, setPlant] = useState('All Plants');
  const [fromDate, setFromDate] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedKpi, setSelectedKpi] = useState<string | null>(null);
  const [syncTime, setSyncTime] = useState(new Date());

  // Update sync time when data changes
  useEffect(() => {
    setSyncTime(new Date());
  }, [orders, entries]);

  const validateDates = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    
    if (isAfter(s, e)) {
      setError('From Date must NOT be greater than To Date');
      return false;
    }
    setError('');
    return true;
  };

  const handleFromDateChange = (val: string) => {
    setFromDate(val);
    validateDates(val, toDate);
  };

  const handleToDateChange = (val: string) => {
    setToDate(val);
    validateDates(fromDate, val);
  };

  const filteredOrders = useMemo(() => {
    try {
      const activePlantNames = activePlants || [];
      
      return (orders || []).filter(o => {
        if (!o || !o.date) return false;
        
        const isFromActivePlant = activePlantNames.includes(o.plant);
        const matchesPlant = plant === 'All Plants' ? isFromActivePlant : o.plant === plant;
        
        const matchesDate = o.date >= fromDate && o.date <= toDate;
        
        return matchesPlant && matchesDate;
      });
    } catch (err) {
      console.error("Error filtering orders:", err);
      return [];
    }
  }, [orders, plant, fromDate, toDate, activePlants]);

  const kpiData = useMemo(() => {
    try {
      const activePlantNames = activePlants || [];
      const ordersToProcess = filteredOrders || [];
      const entriesToProcess = entries || [];

      const open = ordersToProcess.filter(o => o.remainingQty > 0);
      const indent = ordersToProcess.filter(o => o.status === 'Indent');
      const loading = ordersToProcess.filter(o => o.status === 'Loading');
      const inTransit = ordersToProcess.filter(o => o.status === 'In-Transit');
      const podPending = ordersToProcess.filter(o => o.status === 'POD Pending');
      const closed = ordersToProcess.filter(o => o.status === 'Closed');
      const cancelled = ordersToProcess.filter(o => o.status === 'Cancelled');
      
      const availableVehicles = entriesToProcess.filter(e => {
        const isFromActivePlant = activePlantNames.includes(e.plant);
        return e.status === 'INSIDE' && 
          e.purpose === 'Loading' && 
          (plant === 'All Plants' ? isFromActivePlant : e.plant === plant);
      });

      return [
        { id: 'open', label: 'Open Order', value: open.length, sub: 'Pending fulfillment', icon: Package, color: 'text-orange-600', bg: 'bg-orange-50', data: open },
        { id: 'indent', label: 'Indent Assigned', value: indent.length, sub: 'Vehicle assigned', icon: CheckCircle2, color: 'text-blue-600', bg: 'bg-blue-50', data: indent },
        { id: 'loading', label: 'Loading Trips', value: loading.length, sub: 'Currently at gate', icon: Clock, color: 'text-purple-600', bg: 'bg-purple-50', data: loading },
        { id: 'transit', label: 'In-Transit Trips', value: inTransit.length, sub: 'On the road', icon: TrendingUp, color: 'text-green-600', bg: 'bg-green-50', data: inTransit },
        { id: 'pod', label: 'POD Pending', value: podPending.length, sub: 'Awaiting documents', icon: FileText, color: 'text-amber-600', bg: 'bg-amber-50', data: podPending },
        { id: 'closed', label: 'Closed Trips', value: closed.length, sub: 'Successfully delivered', icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50', data: closed },
        { id: 'cancelled', label: 'Cancelled Trips', value: cancelled.length, sub: 'Voided orders', icon: X, color: 'text-red-600', bg: 'bg-red-50', data: cancelled },
        { id: 'available', label: 'Available Vehicle', value: availableVehicles.length, sub: 'Ready for loading', icon: Truck, color: 'text-blue-600', bg: 'bg-blue-50', data: availableVehicles },
        { id: 'fleet', label: 'Fleet Type', value: new Set(ordersToProcess.map(o => o.vehicleNumber).filter(Boolean)).size, sub: 'Unique vehicles', icon: Layers, color: 'text-indigo-600', bg: 'bg-indigo-50', data: ordersToProcess.filter(o => o.vehicleNumber) },
        { id: 'total', label: 'Total Trips', value: ordersToProcess.length, sub: 'Total processed', icon: Truck, color: 'text-slate-900', bg: 'bg-slate-100', data: ordersToProcess },
      ];
    } catch (err) {
      console.error("Error calculating KPI data:", err);
      return [];
    }
  }, [filteredOrders, entries, plant, activePlants]);

  const displayDate = (dateStr: string) => {
    try {
      return formatDate(new Date(dateStr));
    } catch (e) {
      return dateStr;
    }
  };

  const calculateStayHours = (entryTime: string) => {
    try {
      const inTime = new Date(entryTime.replace(/-/g, ' ')).getTime();
      const now = new Date().getTime();
      const diffMs = now - inTime;
      const totalMinutes = Math.floor(Math.max(0, diffMs) / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    } catch (e) {
      return '-';
    }
  };

  const handleExportCSV = (id: string, data: any[]) => {
    const currentHeaders = DASHBOARD_TABLE_HEADERS[id] || DASHBOARD_TABLE_HEADERS.open;
    
    const csvRows = data.map(row => {
      return currentHeaders.map(h => {
        let val: any = '-';
        if (h === 'Plant') val = row.plant;
        if (h === 'Consignor') val = row.consignor;
        if (h === 'From') val = row.from;
        if (h === 'Consignee') val = row.consignee;
        if (h === 'Ship to Party') val = row.shipToParty;
        if (h === 'Order Qty-UOM') val = `${row.quantity} ${row.uom}`;
        if (h === 'Dispatched Qty-UOM') val = `${row.dispatchedQty || 0} ${row.uom}`;
        if (h === 'Remaining Qty-UOM') val = `${row.remainingQty} ${row.uom}`;
        if (h === 'Vehicle Number') val = row.vehicleNumber;
        if (h === 'Driver Mobile') val = row.driverMobile;
        if (h === 'Vehicle Owner Mobile') val = row.vehicleOwnerMobile;
        if (h === 'Invoice') val = row.invoice;
        if (h === 'CN Number') val = row.cnNumber;
        if (h === 'Transporter Name') val = row.transporterName;
        if (h === 'Fleet Type') val = row.fleetType;
        if (h === 'Driver Name') val = row.driverName;
        if (h === 'Purpose') val = row.purpose;
        if (h === 'In Date Time') val = row.entryTime;
        if (h === 'Stay Hour') val = calculateStayHours(row.entryTime);
        
        return `"${String(val || '-').replace(/"/g, '""')}"`;
      }).join(',');
    });

    const csvContent = [currentHeaders.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${id}_report_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderTable = (id: string, data: any[]) => {
    const currentHeaders = DASHBOARD_TABLE_HEADERS[id] || DASHBOARD_TABLE_HEADERS.open;

    return (
      <div className="w-full overflow-auto max-h-[60vh] border border-slate-200 rounded-xl">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead className="bg-slate-50 sticky top-0 z-10 border-b border-slate-200">
            <tr>
              {currentHeaders.map(h => (
                <th key={h} className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.map((row, i) => (
              <tr key={i} className="hover:bg-slate-50 transition-colors">
                {currentHeaders.map(h => {
                  let val: any = '-';
                  if (h === 'Plant') val = row.plant;
                  if (h === 'Consignor') val = row.consignor;
                  if (h === 'From') val = row.from;
                  if (h === 'Consignee') val = row.consignee;
                  if (h === 'Ship to Party') val = row.shipToParty;
                  if (h === 'Order Qty-UOM') val = `${row.quantity} ${row.uom}`;
                  if (h === 'Dispatched Qty-UOM') val = `${row.dispatchedQty || 0} ${row.uom}`;
                  if (h === 'Remaining Qty-UOM') val = `${row.remainingQty} ${row.uom}`;
                  if (h === 'Vehicle Number') val = row.vehicleNumber;
                  if (h === 'Driver Mobile') val = row.driverMobile;
                  if (h === 'Vehicle Owner Mobile') val = row.vehicleOwnerMobile;
                  if (h === 'Invoice') val = row.invoice;
                  if (h === 'CN Number') val = row.cnNumber;
                  if (h === 'Transporter Name') val = row.transporterName;
                  if (h === 'Fleet Type') val = row.fleetType;
                  if (h === 'Status') val = row.status;
                  
                  // Gate Entry fields
                  if (h === 'Driver Name') val = row.driverName;
                  if (h === 'Purpose') val = row.purpose;
                  if (h === 'In Date Time') val = row.entryTime;
                  if (h === 'Stay Hour') val = calculateStayHours(row.entryTime);

                  return (
                    <td key={h} className="px-6 py-4 text-sm font-bold text-slate-700 whitespace-nowrap">
                      {val || '-'}
                    </td>
                  );
                })}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={currentHeaders.length} className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">
                  No records found for this category
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Filters Header */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-6">
        <div className="flex items-center gap-6 flex-1">
          <div className="flex items-center gap-3 pr-6 border-r border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Filter size={20} />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider">Dashboard</h2>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Analytics Overview</p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-6">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">Plant Selection</label>
              <select 
                className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 transition-all cursor-pointer"
                value={plant}
                onChange={(e) => setPlant(e.target.value)}
              >
                <option>All Plants</option>
                {activePlants.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">From Date</label>
              <div className="relative group">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={16} />
                <input 
                  type="date" 
                  className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  value={fromDate}
                  onChange={(e) => handleFromDateChange(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-400 uppercase ml-1 tracking-widest">To Date</label>
              <div className="relative group">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-primary transition-colors" size={16} />
                <input 
                  type="date" 
                  className="bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 py-2 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                  value={toDate}
                  onChange={(e) => handleToDateChange(e.target.value)}
                />
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 text-red-600 text-xs font-bold bg-red-50 px-4 py-2 rounded-xl border border-red-100 animate-in slide-in-from-left-2">
                <AlertCircle size={16} />
                {error}
              </div>
            )}
          </div>
        </div>

        <div className="text-right hidden sm:block">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Last Sync</p>
          <p className="text-xs font-black text-slate-700">{format(syncTime, 'dd-MMM-yyyy • hh:mm a').toUpperCase()}</p>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {isLoading ? (
          Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm animate-pulse">
              <div className="flex justify-between items-start mb-6">
                <div className="w-12 h-12 rounded-2xl bg-slate-100" />
                <div className="w-16 h-6 rounded-full bg-slate-100" />
              </div>
              <div className="h-8 w-24 bg-slate-100 rounded-lg mb-2" />
              <div className="h-4 w-32 bg-slate-100 rounded-lg" />
            </div>
          ))
        ) : (
          kpiData.map((kpi, i) => (
            <motion.div 
              key={i} 
              whileHover={{ y: -5 }}
              onClick={() => setSelectedKpi(kpi.id)}
              className="bg-white p-6 rounded-[2.5rem] border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 group cursor-pointer relative overflow-hidden"
            >
              <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Maximize2 size={14} className="text-slate-300" />
              </div>
              <div className="flex justify-between items-start mb-6">
                <div className={cn("p-4 rounded-2xl transition-transform group-hover:scale-110 duration-300 shadow-sm", kpi.bg, kpi.color)}>
                  <kpi.icon size={24} />
                </div>
                <div className="flex items-center gap-1 text-[10px] font-black px-3 py-1.5 rounded-full bg-slate-50 text-slate-500 uppercase tracking-tighter">
                  Live
                </div>
              </div>
              <p className="text-4xl font-black text-slate-800 mb-1 tracking-tight">{kpi.value}</p>
              <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-1">{kpi.label}</h4>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-tight">{kpi.sub}</p>
            </motion.div>
          ))
        )}
        {!isLoading && kpiData.length === 0 && (
          <div className="col-span-full bg-white p-12 rounded-[2.5rem] border border-slate-200 shadow-sm text-center">
            <AlertCircle size={48} className="mx-auto text-slate-300 mb-4" />
            <p className="text-slate-500 font-bold uppercase tracking-widest">No dashboard data available</p>
            <p className="text-xs text-slate-400 mt-2">Please check your plant access or date filters</p>
          </div>
        )}
      </div>

      {/* Charts Placeholder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight">Trip Status Distribution</h3>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-primary" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Active Orders</span>
            </div>
          </div>
          <div className="h-80 w-full relative min-h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kpiData.filter(k => ['open', 'indent', 'loading', 'transit', 'pod', 'closed', 'cancelled'].includes(k.id))}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="label" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 700 }}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '12px' }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} barSize={40}>
                  {kpiData.filter(k => ['open', 'indent', 'loading', 'transit', 'pod', 'closed', 'cancelled'].includes(k.id)).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={
                      entry.id === 'open' ? '#ea580c' : 
                      entry.id === 'indent' ? '#2563eb' :
                      entry.id === 'loading' ? '#9333ea' :
                      entry.id === 'transit' ? '#16a34a' : 
                      entry.id === 'pod' ? '#d97706' :
                      entry.id === 'closed' ? '#059669' : '#dc2626'
                    } />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-slate-800 uppercase tracking-tight">Recent Activity</h3>
            <button className="text-xs font-bold text-primary uppercase tracking-widest hover:underline">View All</button>
          </div>
          <div className="space-y-4 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
            {(orders || []).slice().reverse().slice(0, 5).map((order, i) => (
              <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-primary/20 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center shadow-sm",
                    order.status === 'Open Order' ? 'bg-orange-50 text-orange-600' :
                    order.status === 'Loading' ? 'bg-purple-50 text-purple-600' :
                    order.status === 'In-Transit' ? 'bg-green-50 text-green-600' :
                    'bg-slate-100 text-slate-600'
                  )}>
                    <Truck size={18} />
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{order.saleOrder}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{order.plant} • {order.status}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-black text-slate-800">{order.quantity} {order.uom}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{formatDate(order.date)}</p>
                </div>
              </div>
            ))}
            {(!orders || orders.length === 0) && (
              <div className="text-center py-12">
                <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">No recent activity</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Popup Modal */}
      <AnimatePresence>
        {selectedKpi && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-0">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedKpi(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.98, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 20 }}
              className="relative w-full h-full bg-white shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Sticky Header */}
              <div className="sticky top-0 z-20 bg-white p-8 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn("p-4 rounded-2xl", kpiData.find(k => k.id === selectedKpi)?.bg, kpiData.find(k => k.id === selectedKpi)?.color)}>
                    {React.createElement(kpiData.find(k => k.id === selectedKpi)?.icon || Package, { size: 24 })}
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-slate-800 tracking-tight">
                      {kpiData.find(k => k.id === selectedKpi)?.label} Details
                    </h3>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                      Showing {kpiData.find(k => k.id === selectedKpi)?.value} records for {plant}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setSelectedKpi(null)}
                  className="p-3 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-800"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-auto p-8">
                {renderTable(selectedKpi, kpiData.find(k => k.id === selectedKpi)?.data || [])}
              </div>

              {/* Sticky Footer */}
              <div className="sticky bottom-0 z-20 bg-slate-50 p-8 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Live Data Synchronized</span>
                </div>
                <div className="flex gap-4">
                  <button 
                    onClick={() => handleExportCSV(selectedKpi, kpiData.find(k => k.id === selectedKpi)?.data || [])}
                    className="px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold text-sm hover:bg-slate-100 transition-colors flex items-center gap-2"
                  >
                    <ExternalLink size={16} /> Export CSV
                  </button>
                  <button 
                    onClick={() => setSelectedKpi(null)}
                    className="px-8 py-3 rounded-xl bg-slate-800 text-white font-bold text-sm hover:bg-slate-900 transition-colors"
                  >
                    Close Window
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
