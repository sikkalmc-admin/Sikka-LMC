import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  Download, 
  Search, 
  Calendar, 
  Factory, 
  FileText,
  Filter,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/utils';
import { useMasterData } from '@/context/MasterDataContext';
import { useGateEntries } from '@/context/GateEntryContext';
import { useOrders } from '@/context/OrderContext';
import { useAuth } from '@/context/AuthContext';
import { getActivePlants } from '@/services/getActivePlants';
import * as XLSX from 'xlsx';

type ReportType = 'Gate Entry' | 'Trips' | 'Freight';

export default function ReportAnalysis() {
  const { user } = useAuth();
  const { data: masterData } = useMasterData();
  const { entries } = useGateEntries();
  const { orders } = useOrders();

  const [selectedPlant, setSelectedPlant] = useState('All Plants');
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 15);
    return d.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(new Date().toISOString().split('T')[0]);
  const [reportType, setReportType] = useState<ReportType>('Gate Entry');
  const [isLoading, setIsLoading] = useState(false);

  const activePlants = useMemo(() => {
    const allActivePlants = getActivePlants(masterData.plant);
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return allActivePlants.map(p => p.plant_name);
    }
    return allActivePlants
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [masterData.plant, user]);

  const parseDate = (dateStr?: string) => {
    if (!dateStr) return new Date(0);
    // Handle DD-MMM-YYYY HH:mm
    const parts = dateStr.split(/[- ]/);
    if (parts.length >= 3 && isNaN(Number(parts[1]))) {
      const day = parseInt(parts[0]);
      const monthStr = parts[1].toUpperCase();
      const year = parseInt(parts[2]);
      const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
      const month = months.indexOf(monthStr);
      if (month !== -1) {
        const date = new Date(year, month, day);
        if (parts.length >= 4) {
          const timeParts = parts[3].split(':');
          if (timeParts.length >= 2) {
            date.setHours(parseInt(timeParts[0]), parseInt(timeParts[1]));
          }
        }
        return date;
      }
    }
    return new Date(dateStr);
  };

  const calculateStayHours = (inTime?: string, outTime?: string) => {
    if (!inTime || !outTime) return '-';
    try {
      const start = parseDate(inTime);
      const end = parseDate(outTime);
      const diffMs = end.getTime() - start.getTime();
      if (isNaN(diffMs) || diffMs < 0) return '-';
      
      const totalMinutes = Math.floor(diffMs / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    } catch (e) {
      return '-';
    }
  };

  const reportData = useMemo(() => {
    const start = new Date(fromDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(toDate);
    end.setHours(23, 59, 59, 999);

    if (reportType === 'Gate Entry') {
      return entries.filter(e => {
        const matchesPlant = selectedPlant === 'All Plants' || e.plant === selectedPlant;
        if (!e.entryTime) return false;
        const entryDate = parseDate(e.entryTime);
        const matchesDate = entryDate >= start && entryDate <= end;
        return matchesPlant && matchesDate;
      }).map(e => ({
        'Plant': e.plant,
        'Vehicle Number': e.vehicleNumber,
        'Driver Mobile': e.driverMobile,
        'Driver Name': e.driverName,
        'DL Number': e.dlNumber,
        'Gate In Date Time': e.entryTime || '-',
        'Purpose': e.purpose,
        'Gate Out Date Time': e.exitTime || '-',
        'Stay Hour': calculateStayHours(e.entryTime, e.exitTime),
        'Out Type': e.outType || '-',
        'Consignor': e.consignor || '-',
        'From': e.fromLocation || '-',
        'Consignee': e.consignee || '-',
        'Ship To Party': e.shipToParty || '-',
        'Destination': e.route || '-',
        'Invoice': e.invoice || '-',
        'CN Number': e.cnNumber || '-',
        'Material': e.material || '-',
        'Qty-UOM': `${e.quantity || 0} ${e.uom || ''}`,
        'Username (Entry Done By)': user?.username || 'Admin'
      }));
    }

    if (reportType === 'Trips') {
      return orders.filter(o => {
        const matchesPlant = selectedPlant === 'All Plants' || o.plant === selectedPlant;
        const orderDate = parseDate(o.date);
        const matchesDate = orderDate >= start && orderDate <= end;
        return matchesPlant && matchesDate && o.status !== 'Open Order';
      }).map(o => ({
        'Plant': o.plant,
        'Vehicle Number': o.vehicleNumber || '-',
        'Driver Mobile': o.driverMobile || '-',
        'Driver Name': '-', // Driver name not in Order type, would need to join with GateEntry or Vehicle master
        'Order Number': o.saleOrder,
        'Order Date': o.date,
        'Trip ID': o.tripId || '-',
        'Fleet Type': o.fleetType || '-',
        'Consignor': o.consignor,
        'From': o.from,
        'Consignee': o.consignee,
        'Ship To Party': o.shipToParty,
        'Destination': o.destination,
        'Invoice Numbers': o.invoices?.map(i => i.invoiceNumber).join(', ') || '-',
        'CN Number': o.cnDetails?.cnNumber || '-',
        'CN Date': o.cnDetails?.cnDate || '-',
        'Material': o.material,
        'Total Package': o.invoices?.reduce((acc, inv) => acc + inv.package, 0) || 0,
        'Qty-UOM': `${o.dispatchedQty || 0} ${o.uom}`,
        'Gate Out Date Time': o.timestamp || '-',
        'Arrived Date Time': o.arrivalDate || '-',
        'Unload Date Time': o.unloadDate || '-',
        'Reject Date Time': '-',
        'SRN Number': '-',
        'SRN Date': '-',
        'Re-sent Date': '-',
        'POD Status': o.status === 'Closed' ? 'Received' : 'Pending',
        'Assigned By (Username)': user?.username || 'Admin'
      }));
    }

    if (reportType === 'Freight') {
      return orders.filter(o => {
        const matchesPlant = selectedPlant === 'All Plants' || o.plant === selectedPlant;
        const orderDate = parseDate(o.date);
        const matchesDate = orderDate >= start && orderDate <= end;
        return matchesPlant && matchesDate && o.freightAmount !== undefined;
      }).map(o => {
        const otherCharge = o.otherCharges?.reduce((sum, c) => sum + c.amount, 0) || 0;
        const debitAmount = o.debitDetails?.reduce((sum, d) => sum + d.amount, 0) || 0;
        const tds = o.tdsDetails?.reduce((sum, t) => sum + t.amount, 0) || 0;
        const paidAmount = o.payments?.reduce((sum, p) => sum + p.amount, 0) || 0;
        const payable = (o.freightAmount || 0) + otherCharge - debitAmount - tds;
        const balance = payable - paidAmount;

        return {
          'Plant': o.plant,
          'Vehicle Number': o.vehicleNumber || '-',
          'Driver Mobile': o.driverMobile || '-',
          'Consignor': o.consignor,
          'From': o.from,
          'Consignee': o.consignee,
          'Ship To Party': o.shipToParty,
          'Destination': o.destination,
          'Qty-UOM': `${o.dispatchedQty || o.quantity} ${o.uom}`,
          'Fleet Type': o.fleetType || '-',
          'Transporter Name': o.transporterName || '-',
          'Transporter Mobile': '-',
          'Freight Rate': o.rate || 0,
          'Freight Amount': o.freightAmount || 0,
          'Other charge': otherCharge,
          'Debit amount': debitAmount,
          'TDS': tds,
          'Paid Amount': paidAmount,
          'Paid Date': o.payments?.[o.payments.length - 1]?.date || '-',
          'Balance Amount': balance,
          'Assigned By (Username)': user?.username || 'Admin'
        };
      });
    }

    return [];
  }, [entries, orders, reportType, selectedPlant, fromDate, toDate]);

  const handleExport = () => {
    if (reportData.length === 0) return;
    
    setIsLoading(true);
    setTimeout(() => {
      const ws = XLSX.utils.json_to_sheet(reportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Report");
      
      const fileName = `${reportType.replace(' ', '_')}_${selectedPlant.replace(' ', '_')}_${fromDate}_${toDate}.xlsx`;
      XLSX.writeFile(wb, fileName);
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
              <BarChart3 size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-800">Report Analysis</h3>
              <p className="text-sm text-slate-500">Generate and export detailed operational reports.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Factory size={14} />
                Plant
              </label>
              <select 
                value={selectedPlant}
                onChange={(e) => setSelectedPlant(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              >
                <option value="All Plants">All Plants</option>
                {activePlants.map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar size={14} />
                From Date
              </label>
              <input 
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar size={14} />
                To Date
              </label>
              <input 
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <FileText size={14} />
                Report Type
              </label>
              <select 
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
              >
                <option value="Gate Entry">Gate Entry</option>
                <option value="Trips">Trips</option>
                <option value="Freight">Freight</option>
              </select>
            </div>
          </div>
        </div>

        <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between px-8">
          <div className="flex items-center gap-2 text-slate-500">
            <Filter size={16} />
            <span className="text-sm font-medium">Found {reportData.length} records</span>
          </div>
          <button
            onClick={handleExport}
            disabled={reportData.length === 0 || isLoading}
            className="flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 disabled:shadow-none transition-all"
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Download size={18} />
            )}
            Export to Excel
          </button>
        </div>

        {/* Report Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                {reportData.length > 0 && Object.keys(reportData[0]).map((header) => (
                  <th key={header} className="px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest whitespace-nowrap">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reportData.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  {Object.values(row).map((val, i) => (
                    <td key={i} className="px-6 py-4 text-sm text-slate-600 whitespace-nowrap">
                      {val as React.ReactNode}
                    </td>
                  ))}
                </tr>
              ))}
              {reportData.length === 0 && (
                <tr>
                  <td colSpan={20} className="px-8 py-20 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-400">
                      <AlertCircle size={48} className="opacity-20" />
                      <p className="text-lg font-medium">No data found for selected filters</p>
                      <p className="text-sm">Try adjusting your date range or plant selection.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
