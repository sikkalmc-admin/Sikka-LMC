import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Filter, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  X, 
  AlertCircle,
  MoreVertical,
  Truck,
  Package,
  MapPin,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Navigation,
  Phone,
  User,
  Hash,
  Copy,
  FilePlus,
  Printer,
  Edit,
  ExternalLink,
  Check,
  RotateCcw,
  Trash2,
  Download,
  CreditCard,
  History,
  Info,
  FileSpreadsheet
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { cn, formatDate } from '@/utils';
import { Order } from '@/types';
import { useOrders } from '@/context/OrderContext';
import { useAuth } from '@/context/AuthContext';
import { useMasterData } from '@/context/MasterDataContext';

export default function Freight() {
  const { orders, updateOrder } = useOrders();
  const { user } = useAuth();
  const { data: masterData } = useMasterData();
  
  const isAdmin = user?.role === 'Admin' || user?.username === 'ajaysomra';

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPlant, setSelectedPlant] = useState('All Plants');
  const [selectedTransporter, setSelectedTransporter] = useState('All Transporters');
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 15);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Modal States
  const [showOtherChargeModal, setShowOtherChargeModal] = useState(false);
  const [showDebitModal, setShowDebitModal] = useState(false);
  const [showTDSModal, setShowTDSModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showEditEntriesModal, setShowEditEntriesModal] = useState(false);
  const [editType, setEditType] = useState<'other' | 'debit' | 'tds' | 'pay' | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const activePlants = useMemo(() => {
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return masterData.plant.map(p => p.plant_name);
    }
    return masterData.plant
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [masterData.plant, user]);

  const transporters = useMemo(() => {
    const uniqueTransporters = new Set(orders.filter(o => o.transporterName).map(o => o.transporterName));
    return ['All Transporters', ...Array.from(uniqueTransporters)];
  }, [orders]);

  const freightOrders = useMemo(() => {
    // Only show orders that have been assigned a vehicle (Loading onwards)
    // Filter only for 'Market Hired' fleet type
    return orders.filter(o => {
      // Use string comparison for dates to avoid timezone issues
      const dateMatch = o.date >= fromDate && o.date <= toDate;
      const statusMatch = ['Loading', 'In-Transit', 'Unloading', 'POD Pending', 'Closed'].includes(o.status);
      const fleetMatch = o.fleetType === 'Market Hired';
      const plantMatch = selectedPlant === 'All Plants' || o.plant === selectedPlant;
      const transporterMatch = selectedTransporter === 'All Transporters' || o.transporterName === selectedTransporter;
      const searchMatch = o.id.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          o.vehicleNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          o.cnDetails?.cnNumber?.toLowerCase().includes(searchTerm.toLowerCase());

      return dateMatch && statusMatch && fleetMatch && plantMatch && transporterMatch && searchMatch;
    });
  }, [orders, selectedPlant, selectedTransporter, searchTerm, fromDate, toDate]);

  const totals = useMemo(() => {
    return freightOrders.reduce((acc, o) => {
      const payable = calculatePayable(o);
      const paid = calculatePaid(o);
      const balance = calculateBalance(o);
      const other = o.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0;
      const debit = o.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0;
      const tds = o.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0;

      return {
        freight: acc.freight + (o.freightAmount || 0),
        other: acc.other + other,
        debit: acc.debit + debit,
        tds: acc.tds + tds,
        payable: acc.payable + payable,
        paid: acc.paid + paid,
        balance: acc.balance + balance
      };
    }, { freight: 0, other: 0, debit: 0, tds: 0, payable: 0, paid: 0, balance: 0 });
  }, [freightOrders]);

  const totalPages = Math.ceil(freightOrders.length / itemsPerPage);
  const paginatedOrders = freightOrders.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const calculatePayable = (order: Order) => {
    const freight = order.freightAmount || 0;
    const other = order.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0;
    const debit = order.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0;
    const tds = order.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0;
    return freight + other - debit - tds;
  };

  const calculatePaid = (order: Order) => {
    return order.payments?.reduce((sum, p) => sum + p.amount, 0) || 0;
  };

  const calculateBalance = (order: Order) => {
    return calculatePayable(order) - calculatePaid(order);
  };

  const handleAction = (order: Order, type: 'other' | 'debit' | 'tds' | 'pay') => {
    setSelectedOrder(order);
    if (type === 'other') setShowOtherChargeModal(true);
    if (type === 'debit') setShowDebitModal(true);
    if (type === 'tds') setShowTDSModal(true);
    if (type === 'pay') setShowPayModal(true);
  };

  const handleEditEntries = (order: Order, type: 'other' | 'debit' | 'tds' | 'pay') => {
    if (!isAdmin) return;
    setSelectedOrder(order);
    setEditType(type);
    setShowEditEntriesModal(true);
  };

  const handleExportExcel = () => {
    if (freightOrders.length === 0) {
      const headers = [
        'Plant', 'Trip ID', 'Consignor', 'Consignee', 'Ship To', 'Route', 'CN Number', 'Invoice Numbers',
        'Dispatch Qty', 'UOM', 'Vehicle Number', 'Driver Mobile', 'Transporter Name', 'Rate', 'Freight Amount',
        'Other Charge Total', 'Other Charge Details', 'Debit Amount Total', 'Debit Details', 'TDS Amount',
        'Payable Amount', 'Paid Amount Total', 'Paid Details', 'Balance Amount', 'POD Status'
      ];
      const ws = XLSX.utils.aoa_to_sheet([headers]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Freight Report");
      XLSX.writeFile(wb, `Freight_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
      return;
    }

    const data = freightOrders.map(order => ({
      'Plant': order.plant,
      'Trip ID': order.tripId || order.id,
      'Consignor': order.consignor,
      'Consignee': order.consignee,
      'Ship To': order.shipToParty,
      'Route': order.route || `${order.from} to ${order.destination}`,
      'CN Number': order.cnDetails?.cnNumber || '-',
      'Invoice Numbers': order.invoices?.map(inv => inv.invoiceNumber).join(', ') || '-',
      'Dispatch Qty': order.dispatchedQty,
      'UOM': order.cnDetails?.uom || order.uom,
      'Vehicle Number': order.vehicleNumber || '-',
      'Driver Mobile': order.driverMobile || '-',
      'Transporter Name': order.transporterName || '-',
      'Rate': order.rate || 0,
      'Freight Amount': order.freightAmount || 0,
      'Other Charge Total': order.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0,
      'Other Charge Details': order.otherCharges?.map(c => `${c.type}: ₹${c.amount}`).join(' | ') || 'None',
      'Debit Amount Total': order.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0,
      'Debit Details': order.debitDetails?.map(d => 
        `${d.type}: ₹${d.amount}${d.product ? ` (${d.product}: ${d.shortQty})` : ''}${d.remark ? ` - ${d.remark}` : ''}`
      ).join(' | ') || 'None',
      'TDS Amount': order.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0,
      'Payable Amount': calculatePayable(order),
      'Paid Amount Total': calculatePaid(order),
      'Paid Details': order.payments?.map(p => 
        `${p.date} - ${p.type} (${p.receiver}): ₹${p.amount}`
      ).join(' | ') || 'None',
      'Balance Amount': calculateBalance(order),
      'POD Status': order.podUploaded ? 'Received' : 'Pending'
    }));

    // Add Total Row
    const totalRow = {
      'Plant': 'TOTAL',
      'Trip ID': '',
      'Consignor': '',
      'Consignee': '',
      'Ship To': '',
      'Route': '',
      'CN Number': '',
      'Invoice Numbers': '',
      'Dispatch Qty': 0,
      'UOM': '',
      'Vehicle Number': '',
      'Driver Mobile': '',
      'Transporter Name': '',
      'Rate': 0,
      'Freight Amount': totals.freight,
      'Other Charge Total': totals.other,
      'Other Charge Details': '',
      'Debit Amount Total': totals.debit,
      'Debit Details': '',
      'TDS Amount': totals.tds,
      'Payable Amount': totals.payable,
      'Paid Amount Total': totals.paid,
      'Paid Details': '',
      'Balance Amount': totals.balance,
      'POD Status': ''
    };
    data.push(totalRow);

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Freight Report");
    
    // Auto-size columns
    const maxWidths = Object.keys(data[0]).map(key => {
      const headerLen = key.length;
      const maxDataLen = data.reduce((max, row: any) => Math.max(max, String(row[key] || '').length), 0);
      return Math.max(headerLen, maxDataLen);
    });
    worksheet['!cols'] = maxWidths.map(w => ({ wch: w + 2 }));

    XLSX.writeFile(workbook, `Freight_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 uppercase tracking-tight">Freight Calculation</h1>
          <p className="text-slate-500 font-medium">Manage trip expenses, debits, and payments</p>
        </div>
        <button 
          onClick={handleExportExcel}
          className="flex items-center gap-2 px-6 py-3 bg-green-600 hover:bg-green-700 text-white rounded-2xl font-bold transition-all shadow-lg shadow-green-600/20"
        >
          <FileSpreadsheet size={20} />
          EXPORT EXCEL
        </button>
      </div>

      {/* Filters Section */}
      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[300px]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by Trip ID, Vehicle No, or CN Number..." 
            className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-medium"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 bg-slate-50 px-4 py-3 rounded-2xl border border-transparent focus-within:ring-2 focus-within:ring-primary transition-all">
          <Calendar size={20} className="text-slate-400" />
          <div className="flex items-center gap-2">
            <input 
              type="date" 
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="bg-transparent border-none outline-none text-sm font-bold text-slate-700"
            />
            <span className="text-slate-400 font-bold">to</span>
            <input 
              type="date" 
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="bg-transparent border-none outline-none text-sm font-bold text-slate-700"
            />
          </div>
        </div>
        
        <select 
          className="px-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold text-slate-700"
          value={selectedPlant}
          onChange={(e) => setSelectedPlant(e.target.value)}
        >
          <option value="All Plants">All Plants</option>
          {activePlants.map(plant => (
            <option key={plant} value={plant}>{plant}</option>
          ))}
        </select>

        <select 
          className="px-4 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold text-slate-700"
          value={selectedTransporter}
          onChange={(e) => setSelectedTransporter(e.target.value)}
        >
          {transporters.map(transporter => (
            <option key={transporter} value={transporter}>{transporter}</option>
          ))}
        </select>
      </div>

      {/* Table Section */}
      <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                {[
                  'Plant', 'Trip ID', 'Consignor', 'Consignee', 'Ship To', 'Route', 'CN Number', 'Invoice Numbers', 
                  'Dispatch Qty-UOM', 'Vehicle Details', 'Transporter', 'Rate', 'Freight Amount', 
                  'Other Charge', 'Debit Amount', 'TDS Amount', 'Payable Amount', 'Paid Amount', 'Paid Date', 'Balance', 'POD Status', 'Actions'
                ].map((header) => (
                  <th key={header} className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {paginatedOrders.map((order) => {
                const payable = calculatePayable(order);
                const paid = calculatePaid(order);
                const balance = calculateBalance(order);
                const lastPayment = order.payments?.[order.payments.length - 1];

                return (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 text-sm font-medium text-slate-600 whitespace-nowrap">{order.plant}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800 whitespace-nowrap">{order.tripId || order.id}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{order.consignor}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{order.consignee}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{order.shipToParty}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{order.route || `${order.from} to ${order.destination}`}</td>
                    <td className="px-6 py-4 text-sm font-bold text-primary whitespace-nowrap">{order.cnDetails?.cnNumber || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      {order.invoices?.map(inv => inv.invoiceNumber).join(', ') || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800 whitespace-nowrap">
                      {order.dispatchedQty} {order.cnDetails?.uom || order.uom}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-bold text-slate-800">{order.vehicleNumber || '-'}</p>
                      <p className="text-xs text-slate-500">{order.driverMobile || '-'}</p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <p className="text-sm font-bold text-slate-800">{order.transporterName || '-'}</p>
                    </td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800 whitespace-nowrap">₹{order.rate || 0}</td>
                    <td className="px-6 py-4 text-sm font-bold text-slate-800 whitespace-nowrap">₹{order.freightAmount || 0}</td>
                    
                    {/* Other Charge */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="relative group/tooltip">
                        {isAdmin ? (
                          <button 
                            onClick={() => handleEditEntries(order, 'other')}
                            className="text-sm font-bold text-blue-600 hover:underline decoration-blue-300 underline-offset-4"
                          >
                            ₹{order.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0}
                          </button>
                        ) : (
                          <span className="text-sm font-bold text-blue-600">₹{order.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0}</span>
                        )}
                        {order.otherCharges && order.otherCharges.length > 0 && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tooltip:block z-50">
                            <div className="bg-slate-800 text-white text-[10px] p-2 rounded shadow-lg whitespace-nowrap">
                              {order.otherCharges.map((c, idx) => (
                                <div key={idx}>{c.type}: ₹{c.amount}</div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* Debit Amount */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="relative group/tooltip">
                        {isAdmin ? (
                          <button 
                            onClick={() => handleEditEntries(order, 'debit')}
                            className="text-sm font-bold text-red-600 hover:underline decoration-red-300 underline-offset-4"
                          >
                            ₹{order.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0}
                          </button>
                        ) : (
                          <span className="text-sm font-bold text-red-600">₹{order.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0}</span>
                        )}
                        {order.debitDetails && order.debitDetails.length > 0 && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tooltip:block z-50">
                            <div className="bg-slate-800 text-white text-[10px] p-2 rounded shadow-lg whitespace-nowrap">
                              {order.debitDetails.map((d, idx) => (
                                <div key={idx}>
                                  {d.type}: ₹{d.amount} 
                                  {d.product && ` (${d.product}: ${d.shortQty})`}
                                  {d.remark && ` - ${d.remark}`}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    {/* TDS Amount */}
                    <td className="px-6 py-4 text-sm font-bold text-orange-600 whitespace-nowrap">
                      {isAdmin ? (
                        <button 
                          onClick={() => handleEditEntries(order, 'tds')}
                          className="hover:underline decoration-orange-300 underline-offset-4"
                        >
                          ₹{order.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0}
                        </button>
                      ) : (
                        <>₹{order.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0}</>
                      )}
                    </td>

                    {/* Payable Amount */}
                    <td className="px-6 py-4 text-sm font-black text-slate-800 whitespace-nowrap">₹{payable}</td>

                    {/* Paid Amount */}
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="relative group/tooltip">
                        {isAdmin ? (
                          <button 
                            onClick={() => handleEditEntries(order, 'pay')}
                            className="text-sm font-bold text-green-600 hover:underline decoration-green-300 underline-offset-4"
                          >
                            ₹{paid}
                          </button>
                        ) : (
                          <span className="text-sm font-bold text-green-600">₹{paid}</span>
                        )}
                        {order.payments && order.payments.length > 0 && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover/tooltip:block z-50">
                            <div className="bg-slate-800 text-white text-[10px] p-3 rounded-xl shadow-2xl border border-slate-700 min-w-[350px]">
                              <p className="font-black uppercase tracking-widest mb-2 border-b border-slate-700 pb-1 opacity-50">Payment History</p>
                              <table className="w-full text-left border-collapse">
                                <thead>
                                  <tr className="text-[8px] text-slate-400 uppercase tracking-widest">
                                    <th className="pb-1 pr-2">Paid Amount</th>
                                    <th className="pb-1 pr-2">Paid Date</th>
                                    <th className="pb-1 pr-2">Receiver Name</th>
                                    <th className="pb-1 text-right">Payment Type</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-700/50">
                                  {order.payments.map((p, idx) => (
                                    <tr key={idx} className="text-slate-200">
                                      <td className="py-1 pr-2 font-bold text-green-400 whitespace-nowrap">₹{p.amount}</td>
                                      <td className="py-1 pr-2 whitespace-nowrap">{p.date}</td>
                                      <td className="py-1 pr-2 truncate max-w-[100px]">{p.receiver || '-'}</td>
                                      <td className="py-1 text-right">{p.type}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">{lastPayment?.date || '-'}</td>
                    <td className="px-6 py-4 text-sm font-black text-slate-800 whitespace-nowrap">₹{balance}</td>
                    
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={cn(
                        "px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                        order.podUploaded ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      )}>
                        {order.podUploaded ? 'Received' : 'Pending'}
                      </span>
                    </td>

                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex gap-2">
                        <button 
                          onClick={() => handleAction(order, 'other')}
                          className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                          title="Add Other Charge"
                        >
                          <Plus size={16} />
                        </button>
                        <button 
                          onClick={() => handleAction(order, 'debit')}
                          className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                          title="Add Debit"
                        >
                          <Trash2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleAction(order, 'tds')}
                          className="p-2 hover:bg-orange-50 text-orange-600 rounded-lg transition-colors"
                          title="Add TDS"
                        >
                          <Hash size={16} />
                        </button>
                        <button 
                          onClick={() => handleAction(order, 'pay')}
                          disabled={balance <= 0}
                          className={cn(
                            "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                            balance <= 0 
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
                              : "bg-green-600 hover:bg-green-700 text-white"
                          )}
                        >
                          Pay
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 border-t-2 border-slate-200">
              <tr className="font-black text-slate-800">
                <td colSpan={12} className="px-6 py-4 text-right text-[10px] uppercase tracking-widest text-slate-400">Total</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap">₹{totals.freight}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap text-blue-600">₹{totals.other}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap text-red-600">₹{totals.debit}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap text-orange-600">₹{totals.tds}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap">₹{totals.payable}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap text-green-600">₹{totals.paid}</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap">-</td>
                <td className="px-6 py-4 text-sm whitespace-nowrap">₹{totals.balance}</td>
                <td colSpan={2} className="px-6 py-4"></td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <p className="text-sm text-slate-500 font-medium">
            Showing <span className="text-slate-800 font-bold">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="text-slate-800 font-bold">{Math.min(currentPage * itemsPerPage, freightOrders.length)}</span> of <span className="text-slate-800 font-bold">{freightOrders.length}</span> trips
          </p>
          <div className="flex gap-2">
            <button 
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 hover:bg-white rounded-xl disabled:opacity-50 transition-all border border-transparent hover:border-slate-200"
            >
              <ChevronLeft size={20} />
            </button>
            <button 
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 hover:bg-white rounded-xl disabled:opacity-50 transition-all border border-transparent hover:border-slate-200"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showOtherChargeModal && selectedOrder && (
          <OtherChargeModal 
            order={selectedOrder} 
            onClose={() => setShowOtherChargeModal(false)}
            onUpdate={(updatedOrder) => {
              updateOrder(updatedOrder);
              setShowOtherChargeModal(false);
            }}
          />
        )}
        {showDebitModal && selectedOrder && (
          <DebitModal 
            order={selectedOrder} 
            onClose={() => setShowDebitModal(false)}
            onUpdate={(updatedOrder) => {
              updateOrder(updatedOrder);
              setShowDebitModal(false);
            }}
          />
        )}
        {showTDSModal && selectedOrder && (
          <TDSModal 
            order={selectedOrder} 
            onClose={() => setShowTDSModal(false)}
            onUpdate={(updatedOrder) => {
              updateOrder(updatedOrder);
              setShowTDSModal(false);
            }}
          />
        )}
        {showPayModal && selectedOrder && (
          <PayModal 
            order={selectedOrder} 
            onClose={() => setShowPayModal(false)}
            onUpdate={(updatedOrder) => {
              updateOrder(updatedOrder);
              setShowPayModal(false);
            }}
            balance={calculateBalance(selectedOrder)}
          />
        )}
        {showEditEntriesModal && selectedOrder && editType && (
          <EditEntriesModal 
            order={selectedOrder} 
            type={editType}
            onClose={() => {
              setShowEditEntriesModal(false);
              setEditType(null);
            }}
            onUpdate={(updatedOrder) => {
              updateOrder(updatedOrder);
              setShowEditEntriesModal(false);
              setEditType(null);
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ModalHeader({ title, order, onClose }: { title: string, order: Order, onClose: () => void }) {
  return (
    <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
      <div>
        <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">{title}</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-x-6 gap-y-2 mt-2">
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Plant / Trip ID</span>
            <span className="text-xs font-bold text-slate-700">{order.plant} / {order.tripId || order.id}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Ship To / Route</span>
            <span className="text-xs font-bold text-slate-700 truncate max-w-[150px]">{order.shipToParty} / {order.route || `${order.from} to ${order.destination}`}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">CN / Vehicle</span>
            <span className="text-xs font-bold text-slate-700">{order.cnDetails?.cnNumber || '-'} / {order.vehicleNumber}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Transporter / Freight</span>
            <span className="text-xs font-bold text-slate-700">{order.transporterName || '-'} / ₹{order.freightAmount || 0}</span>
          </div>
        </div>
      </div>
      <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-2xl transition-colors text-slate-400">
        <X size={24} />
      </button>
    </div>
  );
}

function OtherChargeModal({ order, onClose, onUpdate }: { order: Order, onClose: () => void, onUpdate: (order: Order) => void }) {
  const [amount, setAmount] = useState<number>(0);
  const [type, setType] = useState('Labor charge');

  const handlePost = () => {
    if (amount <= 0) return;
    const newCharge = { amount, type, timestamp: new Date().toISOString() };
    const updatedOrder = {
      ...order,
      otherCharges: [...(order.otherCharges || []), newCharge]
    };
    onUpdate(updatedOrder);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <ModalHeader title="Add Other Charge" order={order} onClose={onClose} />
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Other Charge Amount <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                value={amount} 
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Charge Type <span className="text-red-500">*</span></label>
              <select 
                value={type} 
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                {['Labor charge', 'Detention charge', 'Extra distance', 'Multiple Point', 'Return charge', 'other'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={handlePost} className="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-4 rounded-2xl font-bold transition-all">POST</button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}

function DebitModal({ order, onClose, onUpdate }: { order: Order, onClose: () => void, onUpdate: (order: Order) => void }) {
  const [amount, setAmount] = useState<number>(0);
  const [type, setType] = useState('Material Shortage');
  const [product, setProduct] = useState('');
  const [shortQty, setShortQty] = useState<number>(0);
  const [remark, setRemark] = useState('');

  const handlePost = () => {
    if (amount <= 0) return;
    const newDebit = { amount, type, product, shortQty, remark, timestamp: new Date().toISOString() };
    const updatedOrder = {
      ...order,
      debitDetails: [...(order.debitDetails || []), newDebit]
    };
    onUpdate(updatedOrder);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <ModalHeader title="Add Debit" order={order} onClose={onClose} />
        <div className="p-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Debit Amount <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                value={amount} 
                onChange={(e) => setAmount(Number(e.target.value))}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Debit Type <span className="text-red-500">*</span></label>
              <select 
                value={type} 
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                {['Material Shortage', 'Delay Delivery', 'Other'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {type === 'Material Shortage' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Product Name</label>
                <input 
                  type="text" 
                  value={product} 
                  onChange={(e) => setProduct(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                />
              </div>
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Short Qty</label>
                <input 
                  type="number" 
                  value={shortQty} 
                  onChange={(e) => setShortQty(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                />
              </div>
            </div>
          )}

          {type === 'Other' && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Remark</label>
              <textarea 
                value={remark} 
                onChange={(e) => setRemark(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold h-24 resize-none"
              />
            </div>
          )}
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={handlePost} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-4 rounded-2xl font-bold transition-all">POST</button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}

function TDSModal({ order, onClose, onUpdate }: { order: Order, onClose: () => void, onUpdate: (order: Order) => void }) {
  const [amount, setAmount] = useState<number>(0);

  const handlePost = () => {
    if (amount <= 0) return;
    const newTDS = { amount, timestamp: new Date().toISOString() };
    const updatedOrder = {
      ...order,
      tdsDetails: [...(order.tdsDetails || []), newTDS]
    };
    onUpdate(updatedOrder);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden">
        <ModalHeader title="Add TDS" order={order} onClose={onClose} />
        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">TDS Amount <span className="text-red-500">*</span></label>
            <input 
              type="number" 
              value={amount} 
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-2xl"
            />
          </div>
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={handlePost} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-2xl font-bold transition-all">POST</button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}

function PayModal({ order, onClose, onUpdate, balance }: { order: Order, onClose: () => void, onUpdate: (order: Order) => void, balance: number }) {
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [receiver, setReceiver] = useState('');
  const [type, setType] = useState('Banking');
  const [error, setError] = useState<string | null>(null);

  const handlePost = () => {
    setError(null);
    if (amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }
    if (amount > balance) {
      setError(`Maximum payable is ₹${balance}`);
      return;
    }

    // POD Restriction: If POD is pending, must maintain at least 500 balance
    if (!order.podUploaded && (balance - amount < 500)) {
      setError("POD is pending. Minimum ₹500.00 balance must be maintained until POD is received.");
      return;
    }

    const newPayment = { amount, date, receiver, type, timestamp: new Date().toISOString() };
    const updatedOrder = {
      ...order,
      payments: [...(order.payments || []), newPayment]
    };
    onUpdate(updatedOrder);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <ModalHeader title="Make Payment" order={order} onClose={onClose} />
        <div className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600 animate-in fade-in slide-in-from-top-2">
              <AlertCircle size={20} />
              <p className="text-sm font-bold uppercase tracking-tight">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Paid Amount <span className="text-red-500">*</span></label>
              <input 
                type="number" 
                value={amount || ''} 
                onChange={(e) => setAmount(Number(e.target.value))}
                max={balance}
                placeholder="Enter amount..."
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-lg"
              />
              <div className="flex justify-between items-center px-1">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Balance: ₹{balance}</p>
                {!order.podUploaded && (
                  <p className="text-[10px] text-orange-500 font-bold uppercase tracking-widest">POD Pending: Min ₹500 Bal</p>
                )}
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Paid Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Receiver Name <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                value={receiver} 
                onChange={(e) => setReceiver(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Payment Type <span className="text-red-500">*</span></label>
              <select 
                value={type} 
                onChange={(e) => setType(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                {['Cash', 'Banking', 'UPI'].map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={handlePost} className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 rounded-2xl font-bold transition-all">POST</button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}

function EditEntriesModal({ order, type, onClose, onUpdate }: { order: Order, type: 'other' | 'debit' | 'tds' | 'pay', onClose: () => void, onUpdate: (order: Order) => void }) {
  const [entries, setEntries] = useState<any[]>(() => {
    if (type === 'other') return [...(order.otherCharges || [])];
    if (type === 'debit') return [...(order.debitDetails || [])];
    if (type === 'tds') return [...(order.tdsDetails || [])];
    if (type === 'pay') return [...(order.payments || [])];
    return [];
  });

  const handleAmountChange = (index: number, newAmount: number) => {
    const newEntries = [...entries];
    newEntries[index] = { ...newEntries[index], amount: newAmount };
    setEntries(newEntries);
  };

  const handleDelete = (index: number) => {
    setEntries(entries.filter((_, i) => i !== index));
  };

  const handleUpdate = () => {
    const updatedOrder = { ...order };
    if (type === 'other') updatedOrder.otherCharges = entries;
    if (type === 'debit') updatedOrder.debitDetails = entries;
    if (type === 'tds') updatedOrder.tdsDetails = entries;
    if (type === 'pay') updatedOrder.payments = entries;
    onUpdate(updatedOrder);
  };

  const getTitle = () => {
    if (type === 'other') return 'Edit Other Charges';
    if (type === 'debit') return 'Edit Debits';
    if (type === 'tds') return 'Edit TDS';
    if (type === 'pay') return 'Edit Payments';
    return 'Edit Entries';
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden">
        <ModalHeader title={getTitle()} order={order} onClose={onClose} />
        <div className="p-8 max-h-[60vh] overflow-y-auto space-y-4 custom-scrollbar">
          {entries.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-bold uppercase tracking-widest">No entries found</div>
          ) : (
            entries.map((entry, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-2xl flex items-center gap-4 group">
                <div className="flex-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                    {entry.type || entry.product || (type === 'tds' ? 'TDS' : 'Entry')} - {entry.date || entry.timestamp?.split('T')[0]}
                  </p>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input 
                      type="number" 
                      value={entry.amount} 
                      onChange={(e) => handleAmountChange(idx, Number(e.target.value))}
                      className="w-full pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                    />
                  </div>
                </div>
                <button 
                  onClick={() => handleDelete(idx)}
                  className="p-2 text-red-400 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))
          )}
        </div>
        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button onClick={handleUpdate} className="flex-1 bg-primary text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-primary/20">UPDATE</button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}
