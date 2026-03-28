import React, { useState, useMemo, useEffect, useRef } from 'react';
import { 
  Search, 
  Filter, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  X, 
  CheckCircle2, 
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
  File,
  Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { format, subDays } from 'date-fns';
import html2pdf from 'html2pdf.js';
import { cn, formatDate } from '@/utils';
import { Order, GateEntry, Invoice, CNDetails } from '@/types';
import { useOrders } from '@/context/OrderContext';
import { useGateEntries } from '@/context/GateEntryContext';
import { useMasterData, Vendor } from '@/context/MasterDataContext';
import { useAuth } from '@/context/AuthContext';
import { useGPS } from '@/context/GPSContext';
import { getActivePlants } from '@/services/getActivePlants';
import { UOM_OPTIONS } from '@/constants';

export default function TripBoard() {
  const { orders, addOrder, updateOrder, deleteOrder } = useOrders();
  const { entries, addEntry, updateEntry } = useGateEntries();
  const { data: masterData } = useMasterData();
  const { user } = useAuth();
  const { gpsData, refreshGPSData, loading: gpsLoading } = useGPS();
  const navigate = useNavigate();
  
  const isAdmin = user?.username === 'ajaysomra';

  const getVehicleLocation = (vehicleNumber?: string) => {
    if (!vehicleNumber) return null;
    return gpsData.find(v => v.vehicleNumber.replace(/\s/g, '').toUpperCase() === vehicleNumber.replace(/\s/g, '').toUpperCase());
  };
  
  const activePlants = useMemo(() => {
    const allActivePlants = getActivePlants(masterData.plant);
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) {
      return allActivePlants.map(p => p.plant_name);
    }
    return allActivePlants
      .filter(p => user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase()))
      .map(p => p.plant_name);
  }, [masterData.plant, user]);

  const [activeTab, setActiveTab] = useState('Open Order');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  
  // Modal States
  const [showIndentModal, setShowIndentModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showCancelTripModal, setShowCancelTripModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showCNModal, setShowCNModal] = useState(false);
  const [showEditVehicleModal, setShowEditVehicleModal] = useState(false);
  const [showTrackingLinkModal, setShowTrackingLinkModal] = useState(false);
  const [showArrivedModal, setShowArrivedModal] = useState(false);
  const [showUnloadModal, setShowUnloadModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showPODModal, setShowPODModal] = useState(false);
  const [showSRNModal, setShowSRNModal] = useState(false);
  const [showReIndentConfirmModal, setShowReIndentConfirmModal] = useState(false);
  const [podModalMode, setPodModalMode] = useState<'upload' | 'view' | 'update'>('upload');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrderForAction, setSelectedOrderForAction] = useState<Order | null>(null);
  const [actionDate, setActionDate] = useState(new Date().toISOString().split('T')[0]);
  const [actionTime, setActionTime] = useState(new Date().toTimeString().slice(0, 5));
  const [rejectReason, setRejectReason] = useState('');
  const [indentQty, setIndentQty] = useState<number>(0);
  const [selectedPlant, setSelectedPlant] = useState('All Plants');
  const [fromDate, setFromDate] = useState(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Assign Vehicle Form State
  const [assignFormData, setAssignFormData] = useState({
    vehicleType: 'existing' as 'existing' | 'new',
    vehicleNumber: '',
    driverMobile: '',
    vehicleOwnerMobile: '',
    fleetType: 'Own' as 'Own' | 'Contract' | 'Market Hired',
    transporterName: '',
    rate: 0,
    freightAmount: 0,
    isFixCharge: false,
  });

  const handleOpenInvoiceModal = (order: Order) => {
    setSelectedOrder(order);
    setShowInvoiceModal(true);
  };

  const handleOpenCNModal = (order: Order) => {
    if (!order.invoices || order.invoices.length === 0) {
      alert("Please add invoice details before generating CN.");
      return;
    }
    setSelectedOrder(order);
    setShowCNModal(true);
  };

  const handleEditVehicle = (order: Order) => {
    setSelectedOrder(order);
    setShowEditVehicleModal(true);
  };

  const handleOpenTrackingLink = (order: Order) => {
    setSelectedOrder(order);
    setShowTrackingLinkModal(true);
  };

  const handleArrivedClick = (order: Order) => {
    setSelectedOrderForAction(order);
    setActionDate(new Date().toISOString().split('T')[0]);
    setActionTime(new Date().toTimeString().slice(0, 5));
    setShowArrivedModal(true);
  };

  const handleUnloadedClick = (order: Order) => {
    setSelectedOrderForAction(order);
    setActionDate(new Date().toISOString().split('T')[0]);
    setActionTime(new Date().toTimeString().slice(0, 5));
    setShowUnloadModal(true);
  };

  const handleRejectClick = (order: Order) => {
    setSelectedOrderForAction(order);
    setActionDate(new Date().toISOString().split('T')[0]);
    setActionTime(new Date().toTimeString().slice(0, 5));
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handlePostArrived = () => {
    if (selectedOrderForAction) {
      updateOrder({ 
        ...selectedOrderForAction, 
        status: 'Unloading', 
        arrivalDate: `${actionDate} ${actionTime}` 
      });
      setShowArrivedModal(false);
      setSelectedOrderForAction(null);
    }
  };

  const handlePostUnloaded = () => {
    if (selectedOrderForAction) {
      updateOrder({ 
        ...selectedOrderForAction, 
        status: 'POD Pending', 
        unloadDate: `${actionDate} ${actionTime}` 
      });
      setShowUnloadModal(false);
      setSelectedOrderForAction(null);
    }
  };

  const handlePostReject = () => {
    if (selectedOrderForAction) {
      if (rejectReason.trim().split(/\s+/).length > 30) {
        alert("Reason for reject must be maximum 30 words.");
        return;
      }
      updateOrder({ 
        ...selectedOrderForAction, 
        status: 'Rejection', 
        unloadDate: `${actionDate} ${actionTime}`,
        rejectReason: rejectReason
      });
      setShowRejectModal(false);
      setSelectedOrderForAction(null);
    }
  };

  const handleUploadPOD = (order: Order) => {
    setSelectedOrder(order);
    setPodModalMode('upload');
    setShowPODModal(true);
  };

  const handleViewPOD = (order: Order) => {
    setSelectedOrder(order);
    setPodModalMode('view');
    setShowPODModal(true);
  };

  const handleUpdatePOD = (order: Order) => {
    setSelectedOrder(order);
    setPodModalMode('update');
    setShowPODModal(true);
  };

  const handlePostPOD = (podUrl: string, podFileName: string) => {
    if (selectedOrder) {
      updateOrder({
        ...selectedOrder,
        podUploaded: true,
        podUrl,
        podFileName,
        status: 'Closed'
      });
      setShowPODModal(false);
      setSelectedOrder(null);
    }
  };

  const handleConfirmReIndent = () => {
    if (selectedOrder) {
      updateOrder({
        ...selectedOrder,
        status: 'Indent'
      });
      setShowReIndentConfirmModal(false);
      setSelectedOrder(null);
    }
  };

  const handlePostSRN = (srnNumber: string, srnDate: string) => {
    if (selectedOrder) {
      updateOrder({
        ...selectedOrder,
        srnNumber,
        srnDate,
        srnPosted: true,
        status: 'SRN Posted'
      });
      setShowSRNModal(false);
      setSelectedOrder(null);
    }
  };

  const handleRemovePOD = () => {
    if (selectedOrder) {
      updateOrder({
        ...selectedOrder,
        podUploaded: false,
        podUrl: undefined,
        podFileName: undefined,
        status: 'POD Pending' // Move back to POD Pending if POD is removed? 
        // User said "When user click on update POD then current uploaded POD display remove option and upload new POD"
        // If they remove it, they probably want to upload a new one right away.
      });
      // We stay in the modal but switch to upload mode
      setPodModalMode('upload');
    }
  };

  const [showCNPrint, setShowCNPrint] = useState(false);
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<Order | null>(null);

  const handlePrintCN = (order: Order) => {
    if (order.cnDetails) {
      setSelectedOrderForPrint(order);
      setShowCNPrint(true);
      // In a real app, we'd wait for the modal to render then call window.print()
    }
  };

  const handlePostInvoice = (orderId: string, invoices: Invoice[]) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      updateOrder({ ...order, invoices });
    }
    setShowInvoiceModal(false);
  };

  const handlePostCN = (orderId: string, cnDetails: CNDetails) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      // Uniqueness check for CN Number
      const isDuplicateCN = orders.some(o => 
        o.cnDetails?.cnNumber === cnDetails.cnNumber && o.id !== orderId
      );
      if (isDuplicateCN) {
        alert('CN Number already exists. Please use a unique CN Number.');
        return;
      }
      updateOrder({ ...order, cnDetails });
    }
    setShowCNModal(false);
  };

  const handleUpdateVehicle = (orderId: string, vehicleData: any) => {
    const order = orders.find(o => o.id === orderId);
    if (order) {
      updateOrder({ ...order, ...vehicleData });
      // Update Gate Entry if it exists
      const gateEntry = entries.find(ge => ge.tripId === orderId);
      if (gateEntry) {
        // In a real app, we'd have an updateGateEntry function
        // For now, we'll assume the context handles it or we'd need to add it
      }
    }
    setShowEditVehicleModal(false);
  };


  const tabs = ['Open Order', 'Indent', 'Loading', 'In-Transit', 'Unloading', 'POD Pending', 'Closed', 'Rejection', 'Cancelled'];

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    tabs.forEach(tab => {
      counts[tab] = orders.filter(o => {
        const matchesPlant = selectedPlant === 'All Plants' || o.plant === selectedPlant;
        const matchesDate = o.date >= fromDate && o.date <= toDate;
        const matchesTab = tab === 'Open Order' ? o.remainingQty > 0 : 
                          tab === 'Indent' ? (o.status === 'Indent') : 
                          tab === 'Cancelled' ? (o.status === 'Cancelled') :
                          tab === 'POD Pending' ? (o.status === 'POD Pending') :
                          tab === 'Rejection' ? (o.status === 'Rejection' || o.status === 'SRN Posted') :
                          o.status === tab;
        return matchesPlant && matchesDate && matchesTab;
      }).length;
    });
    return counts;
  }, [orders, selectedPlant, fromDate, toDate]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => {
      const isFromActivePlant = activePlants.includes(o.plant);
      const matchesPlant = selectedPlant === 'All Plants' ? isFromActivePlant : o.plant === selectedPlant;
      const matchesDate = o.date >= fromDate && o.date <= toDate;
      const matchesTab = activeTab === 'Open Order' ? o.remainingQty > 0 : 
                        activeTab === 'Indent' ? (o.status === 'Indent') : 
                activeTab === 'Cancelled' ? (o.status === 'Cancelled') :
                activeTab === 'POD Pending' ? (o.status === 'POD Pending') :
                activeTab === 'Rejection' ? (o.status === 'Rejection' || o.status === 'SRN Posted') :
                true; // Fallback for other tabs in this group
      
      // Correcting the matchesTab logic for other tabs
      const finalMatchesTab = (activeTab === 'Open Order' || activeTab === 'Indent' || activeTab === 'Cancelled' || activeTab === 'POD Pending') 
        ? matchesTab 
        : o.status === activeTab;
      
      return matchesPlant && matchesDate && finalMatchesTab;
    });
  }, [orders, activeTab, selectedPlant, fromDate, toDate, activePlants]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredOrders.slice(start, start + itemsPerPage);
  }, [filteredOrders, currentPage]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setExpandedRow(null);
  };

  const handleCreateIndent = (order: Order) => {
    setSelectedOrder(order);
    setIndentQty(order.remainingQty);
    setShowIndentModal(true);
  };

  const handlePostIndent = () => {
    if (!selectedOrder || indentQty <= 0 || indentQty > selectedOrder.remainingQty) return;

    if (indentQty === selectedOrder.remainingQty) {
      // Indenting full remaining quantity
      updateOrder({
        ...selectedOrder,
        remainingQty: 0,
        indentQty: (selectedOrder.indentQty || 0) + indentQty,
        status: 'Indent'
      });
    } else {
      // Partial indent - Split the order
      // 1. Update original order (reduce remainingQty)
      updateOrder({
        ...selectedOrder,
        remainingQty: selectedOrder.remainingQty - indentQty,
      });

      // 2. Create a new order for the indent
      const { id, ...orderData } = selectedOrder;
      addOrder({
        ...orderData,
        quantity: indentQty,
        remainingQty: 0,
        indentQty: indentQty,
        status: 'Indent',
        id: `IND${String(Date.now()).slice(-6)}`
      });
    }

    setShowIndentModal(false);
  };

  const handleCancelOrder = (order: Order) => {
    setSelectedOrder(order);
    setShowCancelModal(true);
  };

  const handleCancelTrip = (order: Order) => {
    setSelectedOrder(order);
    setShowCancelTripModal(true);
  };

  const confirmCancel = () => {
    if (!selectedOrder) return;
    updateOrder({ 
      ...selectedOrder, 
      status: 'Cancelled',
      cancelledBy: user?.username || 'Unknown'
    });
    setShowCancelModal(false);
    setShowCancelTripModal(false);
    setSelectedOrder(null);
  };

  const handleRestoreOrder = (order: Order) => {
    if (window.confirm('Are you sure you want to restore this order?')) {
      updateOrder({ 
        ...order, 
        status: 'Open Order',
        cancelledBy: undefined
      });
    }
  };

  const handleDeleteOrder = (order: Order) => {
    if (window.confirm('Are you sure you want to permanently delete this order?')) {
      deleteOrder(order.id);
    }
  };

  const confirmCancelTrip = () => {
    if (!selectedOrder) return;
    updateOrder({ ...selectedOrder, status: 'Indent' });
    setShowCancelTripModal(false);
  };

  const handleAssignVehicle = (order: Order) => {
    setSelectedOrder(order);
    setAssignFormData({
      vehicleType: 'existing',
      vehicleNumber: '',
      driverMobile: '',
      vehicleOwnerMobile: '',
      fleetType: 'Own',
      transporterName: '',
      rate: 0,
      freightAmount: 0,
      isFixCharge: false,
    });
    setShowAssignModal(true);
  };

  const generateTripId = () => {
    let newTripId = '';
    let isDuplicate = true;
    while (isDuplicate) {
      newTripId = `T${Math.floor(10000000 + Math.random() * 90000000)}`;
      isDuplicate = orders.some(o => o.tripId === newTripId);
    }
    return newTripId;
  };
  const generateGpsLink = (tripId: string) => `https://sikkaind.com/track/${tripId}`;

  const handlePostAssign = () => {
    if (!selectedOrder) return;
    
    // Validation
    if (!assignFormData.vehicleNumber) {
      alert('Please select or enter a vehicle number');
      return;
    }
    if ((selectedOrder.indentQty || 0) <= 0) {
      alert('Indent quantity must be greater than 0');
      return;
    }
    if (assignFormData.fleetType === 'Market Hired') {
      if (!assignFormData.transporterName) {
        alert('Transporter name is required for Market Hired');
        return;
      }
      if (!assignFormData.isFixCharge && assignFormData.rate <= 0) {
        alert('Rate is required for Market Hired');
        return;
      }
      if (assignFormData.isFixCharge && assignFormData.freightAmount <= 0) {
        alert('Freight amount is required for Market Hired');
        return;
      }
    }

    const tripId = generateTripId();
    const gpsLink = generateGpsLink(tripId);

    const updatedOrder: Order = {
      ...selectedOrder,
      status: 'Loading',
      vehicleNumber: assignFormData.vehicleNumber,
      driverMobile: assignFormData.driverMobile,
      vehicleOwnerMobile: assignFormData.vehicleOwnerMobile,
      fleetType: assignFormData.fleetType,
      transporterName: assignFormData.transporterName,
      rate: assignFormData.rate,
      freightAmount: assignFormData.freightAmount,
      tripId: tripId,
      gpsLink: gpsLink,
      dispatchedQty: selectedOrder.indentQty,
      route: `${selectedOrder.from} to ${selectedOrder.destination}`,
      timestamp: new Date().toISOString(),
    };

    updateOrder(updatedOrder);

    // Add to Gate Entry Upcoming if not already in gate
    const existingEntry = entries.find(e => e.vehicleNumber === assignFormData.vehicleNumber && e.status !== 'OUT');
    
    if (!existingEntry) {
      addEntry({
        id: Math.random().toString(36).substr(2, 9),
        plant: selectedOrder.plant,
        vehicleNumber: assignFormData.vehicleNumber,
        driverName: 'Assigned Driver', // Placeholder
        driverMobile: assignFormData.driverMobile,
        dlNumber: 'PENDING',
        purpose: 'Loading',
        entryTime: new Date().toLocaleString(),
        status: 'UPCOMING',
        tripId: updatedOrder.id,
        route: updatedOrder.route,
        assignedQty: selectedOrder.indentQty,
      });
    } else if (existingEntry.status === 'UPCOMING') {
      // Update existing upcoming entry with trip info
      updateEntry(existingEntry.id, {
        tripId: updatedOrder.id,
        route: updatedOrder.route,
        assignedQty: selectedOrder.indentQty,
      });
    }

    setShowAssignModal(false);
  };

  // Helper for Freight Calculation
  useEffect(() => {
    if (!assignFormData.isFixCharge && selectedOrder) {
      setAssignFormData(prev => ({
        ...prev,
        freightAmount: prev.rate * (selectedOrder.indentQty || 0)
      }));
    }
  }, [assignFormData.rate, assignFormData.isFixCharge, selectedOrder]);

  // Filtered Gate-In Vehicles
  const gateInVehicles = useMemo(() => {
    if (!selectedOrder) return [];
    return entries.filter(e => 
      e.plant === selectedOrder.plant && 
      e.status === 'INSIDE' && 
      e.purpose === 'Loading' &&
      !orders.some(o => o.vehicleNumber === e.vehicleNumber && !['Closed', 'Cancelled'].includes(o.status))
    );
  }, [entries, selectedOrder, orders]);

  // Active Vendors
  const activeVendors = useMemo(() => {
    return masterData.vendors.filter(v => v.status === 'Active');
  }, [masterData.vendors]);

  // Helper for dynamic headers and rows
  const getHeaders = () => {
    switch (activeTab) {
      case 'Open Order':
        return ['Trip/Indent ID', 'Plant', 'Consignor', 'Consignee', 'Ship To Party', 'Route', 'Order Qty - UOM', 'Dispatch Qty - UOM', 'Balance Qty - UOM', 'Actions'];
      case 'Indent':
        return ['Trip/Indent ID', 'Plant', 'Consignor', 'Consignee', 'Ship To Party', 'Route', 'Dispatch Qty', 'Actions'];
      case 'Loading':
        return ['Trip ID', 'Sale Order', 'Material', 'Tracking Link', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Dispatch Qty', 'Actions'];
      case 'In-Transit':
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Route', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Unit-UOM', 'Dispatch Qty', 'Actions'];
      case 'Unloading':
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Route', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Unit-UOM', 'Dispatch Qty', 'Actions'];
      case 'POD Pending':
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Route', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Unit-UOM', 'Dispatch Qty', 'Actions'];
      case 'Closed':
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Route', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Unit-UOM', 'Dispatch Qty', 'Actions'];
      case 'Rejection':
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Route', 'Vehicle Details', 'Vehicle Owner Mobile', 'Carrier', 'Invoice', 'CN Number', 'Unit-UOM', 'Dispatch Qty', 'SRN Number', 'SRN Date', 'Actions'];
      case 'Cancelled':
        return ['Plant', 'Consignor', 'from', 'Consignee', 'Ship To Party', 'Destination', 'Vehicle No', 'Driver Mobile', 'Vehicle Owner Mobile', 'Order Qty-UOM', 'Dispatched Qty-UOM', 'Balance Qty-UOM', 'Username', 'Actions'];
      default:
        return ['Trip ID', 'Plant', 'Consignor', 'Consignee', 'Ship To Party', 'Route', 'Order Qty', 'Dispatch Qty', 'Actions'];
    }
  };

  const renderActionButtons = (order: Order) => {
    switch (activeTab) {
      case 'Open Order':
        return (
          <div className="flex gap-2">
            <button 
              onClick={(e) => { e.stopPropagation(); handleCreateIndent(order); }}
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Create Indent
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleCancelOrder(order); }}
              className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Cancel Order
            </button>
          </div>
        );
      case 'Indent':
        return (
          <>
            <button 
              onClick={(e) => { e.stopPropagation(); handleAssignVehicle(order); }}
              className="bg-primary hover:bg-secondary text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Assign Vehicle
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleCancelOrder(order); }}
              className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Cancel Order
            </button>
          </>
        );
      case 'Loading':
        return (
          <button 
            onClick={(e) => { e.stopPropagation(); handleCancelTrip(order); }}
            className="bg-red-50 text-red-600 hover:bg-red-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
          >
            Cancel Trip
          </button>
        );
      case 'In-Transit':
        return (
          <button 
            onClick={(e) => { e.stopPropagation(); handleArrivedClick(order); }}
            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
          >
            Arrived
          </button>
        );
      case 'Unloading':
        return (
          <div className="flex gap-2">
            <button 
              onClick={(e) => { e.stopPropagation(); handleUnloadedClick(order); }}
              className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Unloaded
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleRejectClick(order); }}
              className="bg-red-600 hover:bg-red-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            >
              Reject
            </button>
          </div>
        );
      case 'POD Pending':
        return (
          <button 
            onClick={(e) => { e.stopPropagation(); handleUploadPOD(order); }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
          >
            <FilePlus size={14} />
            Upload POD
          </button>
        );
      case 'Closed':
        return (
          <div className="flex gap-2">
            <button 
              onClick={(e) => { e.stopPropagation(); handleViewPOD(order); }}
              className="bg-slate-100 text-slate-600 hover:bg-slate-200 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
            >
              <Eye size={14} />
              View POD
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleUpdatePOD(order); }}
              className="bg-blue-50 text-blue-600 hover:bg-blue-100 px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1"
            >
              <Edit size={14} />
              Update POD
            </button>
          </div>
        );
      case 'Rejection':
        return (
          <div className="flex gap-2">
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                setSelectedOrder(order);
                setShowReIndentConfirmModal(true);
              }}
              disabled={order.srnPosted}
              className="bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="hidden md:inline">Re-Indent</span>
              <RotateCcw size={14} className="md:hidden" />
            </button>
            <button 
              onClick={(e) => { 
                e.stopPropagation(); 
                setSelectedOrder(order);
                setShowSRNModal(true);
              }}
              disabled={order.srnPosted}
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="hidden md:inline">SRN</span>
              <FilePlus size={14} className="md:hidden" />
            </button>
          </div>
        );
      case 'Cancelled':
        if (!isAdmin) return null;
        return (
          <div className="flex gap-2">
            <button 
              onClick={(e) => { e.stopPropagation(); handleRestoreOrder(order); }}
              className="p-2 hover:bg-green-100 rounded-lg text-green-600 transition-all"
              title="Restore Order"
            >
              <RotateCcw size={16} />
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleDeleteOrder(order); }}
              className="p-2 hover:bg-red-100 rounded-lg text-red-600 transition-all"
              title="Delete Permanently"
            >
              <Trash2 size={16} />
            </button>
          </div>
        );
      default:
        return null;
    }
  };

  const currentHeaders = getHeaders();
  const totalCols = currentHeaders.length + 1;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-4 flex-1">
          <select 
            className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none"
            value={selectedPlant}
            onChange={(e) => setSelectedPlant(e.target.value)}
          >
            <option>All Plants</option>
            {activePlants.map(p => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">From</span>
            <input 
              type="date" 
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none" 
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">To</span>
            <input 
              type="date" 
              className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium outline-none" 
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-16 z-30 bg-slate-50/80 backdrop-blur-md pt-2">
        <div className="flex justify-between items-end border-b border-slate-200">
          <div className="flex gap-6 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent">
            {tabs.map((tab) => (
              <button
                key={tab}
                onClick={() => handleTabChange(tab)}
                className={cn(
                  "pb-4 text-[10px] font-black uppercase tracking-[0.2em] transition-all relative whitespace-nowrap px-2 flex items-center gap-1",
                  activeTab === tab ? "text-primary" : "text-slate-400 hover:text-slate-600"
                )}
              >
                <span>{tab}</span>
                <span className={cn(
                  "text-[10px] font-bold",
                  activeTab === tab ? "text-primary" : "text-slate-400"
                )}>
                  ({tabCounts[tab] || 0})
                </span>
                {activeTab === tab && (
                  <motion.div layoutId="tripTab" className="absolute bottom-0 left-0 right-0 h-1 bg-primary rounded-t-full" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200 sticky top-0 z-20">
              <tr>
                <th className="w-10 px-6 py-4"></th>
                {currentHeaders.map((h, i) => (
                  <th 
                    key={i} 
                    className={cn(
                      "px-6 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider",
                      (h === 'Actions' || h.includes('Qty') || h.includes('Amount')) && "text-right"
                    )}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedOrders.map((order) => (
                <React.Fragment key={order.id}>
                  <tr 
                    className={cn(
                      "hover:bg-slate-50 transition-colors cursor-pointer",
                      expandedRow === order.id && "bg-slate-50 border-l-4 border-primary"
                    )}
                    onClick={() => setExpandedRow(expandedRow === order.id ? null : order.id)}
                  >
                    <td className="px-6 py-4">
                      {expandedRow === order.id ? <ChevronUp size={16} className="text-primary" /> : <ChevronDown size={16} className="text-slate-400" />}
                    </td>
                    {currentHeaders.map((h, i) => {
                      switch (h) {
                        case 'Trip ID':
                        case 'Trip/Indent ID':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800">{order.tripId || order.id}</td>;
                        case 'Sale Order':
                          return <td key={i} className="px-6 py-4 text-sm font-medium text-slate-600">{order.saleOrder}</td>;
                        case 'Material':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.material}</td>;
                        case 'Tracking Link':
                          return (
                            <td key={i} className="px-6 py-4">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenTrackingLink(order);
                                }}
                                className="p-2 hover:bg-primary/10 rounded-lg text-primary transition-all flex items-center gap-2 group"
                              >
                                <ExternalLink size={14} className="group-hover:scale-110 transition-transform" /> 
                                <span className="text-xs font-bold uppercase tracking-wider">Track</span>
                              </button>
                            </td>
                          );
                        case 'Vehicle Details':
                        case 'Vehicle No':
                          return (
                            <td key={i} className="px-6 py-4">
                              {activeTab === 'Closed' ? (
                                <div className="text-left">
                                  <p className="text-sm font-bold text-slate-800">{order.vehicleNumber || '-'}</p>
                                  <p className="text-xs text-slate-500">{order.driverMobile || '-'}</p>
                                </div>
                              ) : (
                                <button 
                                  onClick={(e) => { e.stopPropagation(); handleEditVehicle(order); }}
                                  className="text-left group"
                                >
                                  <p className="text-sm font-bold text-slate-800 group-hover:text-primary transition-colors">{order.vehicleNumber || '-'}</p>
                                  <p className="text-xs text-slate-500">{order.driverMobile || '-'}</p>
                                </button>
                              )}
                            </td>
                          );
                        case 'Carrier':
                          return (
                            <td key={i} className="px-6 py-4 text-sm text-slate-600">
                              {order.cnDetails ? (order.cnDetails.carrierName || order.transporterName || '-') : '-'}
                            </td>
                          );
                        case 'Invoice':
                          return (
                            <td key={i} className="px-6 py-4">
                              {order.invoices && order.invoices.length > 0 ? (
                                <div className="flex items-center gap-2">
                                  <div className="flex flex-col">
                                    {order.invoices.map((inv, idx) => (
                                      <span key={idx} className="text-xs font-bold text-slate-700">{inv.invoiceNumber}</span>
                                    ))}
                                  </div>
                                  {activeTab !== 'Closed' && (
                                    <button 
                                      onClick={(e) => { e.stopPropagation(); handleOpenInvoiceModal(order); }}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-primary"
                                    >
                                      <Edit size={12} />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                activeTab !== 'Closed' ? (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleOpenInvoiceModal(order); }}
                                    className="p-2 hover:bg-primary/10 rounded-lg text-primary transition-all"
                                  >
                                    <Plus size={16} />
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )
                              )}
                            </td>
                          );
                        case 'CN Number':
                          return (
                            <td key={i} className="px-6 py-4">
                              {order.cnDetails ? (
                                <div className="flex items-center gap-2">
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handlePrintCN(order); }}
                                    className="text-sm font-bold text-primary hover:underline"
                                  >
                                    {order.cnDetails.cnNumber}
                                  </button>
                                  {activeTab !== 'Closed' && (
                                    <button 
                                      onClick={(e) => { e.stopPropagation(); handleOpenCNModal(order); }}
                                      className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-primary"
                                    >
                                      <Edit size={12} />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                activeTab !== 'Closed' ? (
                                  <button 
                                    onClick={(e) => { e.stopPropagation(); handleOpenCNModal(order); }}
                                    className="p-2 hover:bg-primary/10 rounded-lg text-primary transition-all"
                                  >
                                    <Plus size={16} />
                                  </button>
                                ) : (
                                  <span className="text-xs text-slate-400">-</span>
                                )
                              )}
                            </td>
                          );
                        case 'Plant':
                          return <td key={i} className="px-6 py-4 text-sm font-medium text-slate-600">{order.plant}</td>;
                        case 'Consignor':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800">{order.consignor}</td>;
                        case 'from':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.from}</td>;
                        case 'Consignee':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800">{order.consignee}</td>;
                        case 'Ship To Party':
                          return <td key={i} className="px-6 py-4 text-sm font-medium text-slate-600">{order.shipToParty || '-'}</td>;
                        case 'Destination':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.destination}</td>;
                        case 'Route':
                          return <td key={i} className="px-6 py-4 text-xs text-slate-500">{order.from} → {order.destination}</td>;
                        case 'Order Qty':
                        case 'Order Qty-UOM':
                        case 'Order Qty - UOM':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800 text-right">{order.quantity} {order.uom}</td>;
                        case 'Unit-UOM':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800 text-right">{order.uom}</td>;
                        case 'Dispatch Qty':
                        case 'Dispatch Qty-UOM':
                        case 'Dispatch Qty - UOM':
                        case 'Dispatched Qty-UOM':
                          const displayQty = order.cnDetails ? order.cnDetails.weight : (activeTab === 'Open Order' ? (order.quantity - order.remainingQty) : (order.indentQty || 0));
                          const displayUom = order.cnDetails ? order.cnDetails.uom : order.uom;
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-primary text-right">{displayQty} {displayUom}</td>;
                        case 'Balance Qty-UOM':
                        case 'Balance Qty - UOM':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-orange-600 text-right">{order.remainingQty} {order.uom}</td>;
                        case 'SRN Number':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800">{order.srnNumber || '-'}</td>;
                        case 'SRN Date':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.srnDate ? formatDate(order.srnDate) : '-'}</td>;
                        case 'Username':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600 font-medium">{order.cancelledBy || '-'}</td>;
                        case 'Vehicle No':
                          return <td key={i} className="px-6 py-4 text-sm font-bold text-slate-800">{order.vehicleNumber || '-'}</td>;
                        case 'Driver Mobile':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.driverMobile || '-'}</td>;
                        case 'Vehicle Owner Mobile':
                          return <td key={i} className="px-6 py-4 text-sm text-slate-600">{order.vehicleOwnerMobile || '-'}</td>;
                        case 'GPS Link':
                          return (
                            <td key={i} className="px-6 py-4 text-sm text-primary font-bold">
                              {order.gpsLink ? <a href={order.gpsLink} target="_blank" rel="noreferrer" className="hover:underline">Track</a> : '-'}
                            </td>
                          );
                        case 'Actions':
                          return (
                            <td key={i} className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-2">
                                {renderActionButtons(order)}
                              </div>
                            </td>
                          );
                        default:
                          return <td key={i} className="px-6 py-4 text-sm text-slate-400">-</td>;
                      }
                    })}
                  </tr>
                  
                  <AnimatePresence>
                    {expandedRow === order.id && (
                      <motion.tr 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-slate-50/50"
                      >
                        <td colSpan={totalCols} className="px-12 py-6">
                          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                            <div className="space-y-4">
                              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Order Details</h4>
                              <div className="space-y-2">
                                <p className="text-sm text-slate-600 flex justify-between"><span>Sale Order:</span> <span className="font-bold text-slate-800">{order.saleOrder}</span></p>
                                <p className="text-sm text-slate-600 flex justify-between"><span>Material:</span> <span className="font-bold text-slate-800">{order.material}</span></p>
                                <p className="text-sm text-slate-600 flex justify-between"><span>Date:</span> <span className="font-bold text-slate-800">{formatDate(order.date)}</span></p>
                              </div>
                            </div>
                            <div className="space-y-4">
                              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Shipping Info</h4>
                              <div className="space-y-2">
                                <p className="text-sm text-slate-600 flex justify-between"><span>Ship To:</span> <span className="font-bold text-slate-800">{order.shipToParty}</span></p>
                                <p className="text-sm text-slate-600 flex justify-between"><span>Route:</span> <span className="font-bold text-slate-800">{order.from} → {order.destination}</span></p>
                              </div>
                            </div>
                            {order.vehicleNumber && (
                              <div className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Vehicle Info</h4>
                                <div className="space-y-2">
                                  <p className="text-sm text-slate-600 flex justify-between"><span>Vehicle:</span> <span className="font-bold text-slate-800">{order.vehicleNumber}</span></p>
                                  <p className="text-sm text-slate-600 flex justify-between"><span>Driver:</span> <span className="font-bold text-slate-800">{order.driverMobile}</span></p>
                                  <p className="text-sm text-slate-600 flex justify-between"><span>Owner Mobile:</span> <span className="font-bold text-slate-800">{order.vehicleOwnerMobile || '-'}</span></p>
                                  <p className="text-sm text-slate-600 flex justify-between"><span>Fleet:</span> <span className="font-bold text-slate-800">{order.fleetType}</span></p>
                                </div>
                              </div>
                            )}
                            {order.vehicleNumber && (
                              <div className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Tracking</h4>
                                <button 
                                  onClick={async () => {
                                    await refreshGPSData();
                                    navigate(`/app/gps-map?vehicle=${order.vehicleNumber}`);
                                  }}
                                  disabled={gpsLoading}
                                  className="inline-flex items-center gap-2 text-primary hover:underline font-bold text-sm disabled:opacity-50"
                                >
                                  <Navigation size={14} className={cn(gpsLoading && "animate-spin")} /> 
                                  Track
                                </button>
                              </div>
                            )}
                          </div>
                          
                          {/* Footer section */}
                          <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap gap-x-12 gap-y-6">
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trip ID</span>
                              <span className="text-sm font-bold text-slate-800">{order.tripId || order.id}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sale Order</span>
                              <span className="text-sm font-bold text-slate-800">{order.saleOrder}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Material</span>
                              <span className="text-sm font-bold text-slate-800">{order.material}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Plant</span>
                              <span className="text-sm font-bold text-slate-800">{order.plant}</span>
                            </div>
                            {order.vehicleNumber && (
                              <div className="flex flex-col flex-1 min-w-[200px]">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Current Location ({order.vehicleNumber})</span>
                                <span className="text-sm font-bold text-primary">
                                  {getVehicleLocation(order.vehicleNumber)?.address || 'Location data not available'}
                                </span>
                                {getVehicleLocation(order.vehicleNumber)?.lastUpdate && (
                                  <span className="text-[10px] text-slate-400 mt-1">
                                    Last updated: {new Date(getVehicleLocation(order.vehicleNumber)!.lastUpdate).toLocaleString()}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
              {paginatedOrders.length === 0 && (
                <tr>
                  <td colSpan={totalCols} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center text-slate-300">
                        <Package size={32} />
                      </div>
                      <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No records found</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination */}
        <div className="px-8 py-6 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-6">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">
            Showing <span className="text-slate-800">{filteredOrders.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0}</span> to <span className="text-slate-800">{Math.min(currentPage * itemsPerPage, filteredOrders.length)}</span> of <span className="text-slate-800">{filteredOrders.length}</span> entries
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 mr-4">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Page</span>
              <select 
                value={currentPage}
                onChange={(e) => setCurrentPage(Number(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold outline-none focus:ring-2 focus:ring-primary/20"
              >
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <option key={p} value={p}>{p}</option>
                ))}
                {totalPages === 0 && <option value={1}>1</option>}
              </select>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">of {totalPages || 1}</span>
            </div>

            <div className="flex gap-2">
              <button 
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft size={18} />
              </button>
              <button 
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages || totalPages === 0}
                className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Indent Modal */}
      <AnimatePresence>
        {showIndentModal && selectedOrder && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowIndentModal(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden">
              <div className="p-8 border-b border-slate-100 bg-slate-50">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-2xl font-bold text-slate-800">Create Indent</h3>
                  <button onClick={() => setShowIndentModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Consignor</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.consignor}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Consignee</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.consignee}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Route</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.from} → {selectedOrder.destination}</p>
                  </div>
                </div>
              </div>

              <div className="p-8 space-y-6">
                <div className="bg-primary/5 p-4 rounded-2xl border border-primary/10 flex justify-between items-center">
                  <span className="text-sm font-bold text-primary">Order Quantity:</span>
                  <span className="text-lg font-black text-primary">{selectedOrder.quantity} {selectedOrder.uom}</span>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Indent Qty</label>
                    <input 
                      type="number" 
                      className="input-field bg-slate-50 text-lg font-bold"
                      value={indentQty}
                      onChange={(e) => setIndentQty(Number(e.target.value))}
                      max={selectedOrder.remainingQty}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1">Remaining Qty</label>
                    <div className="input-field bg-slate-100 text-lg font-bold text-slate-400">
                      {selectedOrder.remainingQty - indentQty}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-8 bg-slate-50 flex gap-4">
                <button onClick={handlePostIndent} disabled={indentQty <= 0 || indentQty > selectedOrder.remainingQty} className="flex-1 bg-primary hover:bg-secondary text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-primary/20 disabled:opacity-50">POST INDENT</button>
                <button onClick={() => setShowIndentModal(false)} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Assign Vehicle Modal */}
      <AnimatePresence>
        {showAssignModal && selectedOrder && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowAssignModal(false)} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative w-full max-w-[95vw] bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
              {/* Header - Read Only Details */}
              <div className="p-8 border-b border-slate-100 bg-slate-50">
                <div className="flex justify-between items-start mb-6">
                  <h3 className="text-2xl font-bold text-slate-800">Assign Vehicle</h3>
                  <button onClick={() => setShowAssignModal(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Plant</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.plant}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consignor Name</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.consignor}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consignee Name</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.consignee}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ship to Party</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.shipToParty || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Route</p>
                    <p className="text-sm font-bold text-slate-800">{selectedOrder.from} → {selectedOrder.destination}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dispatch Qty (Indent Qty)</p>
                    <p className="text-sm font-bold text-primary">{selectedOrder.indentQty} {selectedOrder.uom}</p>
                  </div>
                </div>
              </div>

              {/* Body - Selection Section */}
              <div className="flex-1 overflow-y-auto p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  {/* Left Column - Vehicle Type Selection */}
                  <div className="space-y-8">
                    <div className="space-y-4">
                      <h4 className="inline-block bg-slate-200 px-3 py-1 rounded text-[10px] font-black text-slate-600 uppercase tracking-widest">VEHICLE TYPE SELECTION <span className="text-red-500 ml-1">*</span></h4>
                      <div className="flex gap-6">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input 
                            type="radio" 
                            name="vehicleType" 
                            className="w-5 h-5 text-primary focus:ring-primary border-slate-300"
                            checked={assignFormData.vehicleType === 'existing'}
                            onChange={() => setAssignFormData(prev => ({ ...prev, vehicleType: 'existing', vehicleNumber: '', driverMobile: '', fleetType: 'Own' }))}
                          />
                          <span className="text-sm font-bold text-slate-700 group-hover:text-primary transition-colors">Existing Vehicle</span>
                        </label>
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <input 
                            type="radio" 
                            name="vehicleType" 
                            className="w-5 h-5 text-primary focus:ring-primary border-slate-300"
                            checked={assignFormData.vehicleType === 'new'}
                            onChange={() => setAssignFormData(prev => ({ ...prev, vehicleType: 'new', vehicleNumber: '', driverMobile: '', fleetType: 'Market Hired' }))}
                          />
                          <span className="text-sm font-bold text-slate-700 group-hover:text-primary transition-colors">New Vehicle</span>
                        </label>
                      </div>
                    </div>

                    {assignFormData.vehicleType === 'existing' ? (
                      <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase ml-1">VEHICLE NUMBER <span className="text-red-500">*</span></label>
                          <select 
                            className="input-field py-4 text-lg font-bold"
                            value={assignFormData.vehicleNumber}
                            onChange={(e) => {
                              const entry = gateInVehicles.find(v => v.vehicleNumber === e.target.value);
                              setAssignFormData(prev => ({
                                ...prev,
                                vehicleNumber: e.target.value,
                                driverMobile: entry?.driverMobile || '',
                                fleetType: 'Own' // Default or auto-fetch if available
                              }));
                            }}
                          >
                            <option value="">Select Vehicle</option>
                            {gateInVehicles.map(v => (
                              <option key={v.id} value={v.vehicleNumber}>{v.vehicleNumber} ({v.driverName})</option>
                            ))}
                          </select>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Driver Mobile</label>
                            <div className="input-field bg-slate-50 text-slate-500 flex items-center gap-2 py-4 text-lg font-bold">
                              <Phone size={14} /> {assignFormData.driverMobile || 'Auto-fetch'}
                            </div>
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Fleet Type</label>
                            <select 
                              className="input-field py-4 text-lg font-bold"
                              value={assignFormData.fleetType}
                              onChange={(e) => setAssignFormData(prev => ({ ...prev, fleetType: e.target.value as any }))}
                            >
                              <option>Own</option>
                              <option>Contract</option>
                              <option>Market Hired</option>
                            </select>
                          </div>
                          <div className="space-y-2 col-span-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Vehicle Owner Mobile</label>
                            <input 
                              type="tel" 
                              placeholder="Enter Owner Mobile Number"
                              className="input-field py-4 text-lg font-bold"
                              value={assignFormData.vehicleOwnerMobile}
                              onChange={(e) => setAssignFormData(prev => ({ ...prev, vehicleOwnerMobile: e.target.value }))}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-6 animate-in slide-in-from-left-4 duration-300">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase ml-1">VEHICLE NUMBER <span className="text-red-500">*</span></label>
                          <input 
                            type="text" 
                            placeholder="Enter Vehicle Number"
                            className="input-field py-4 text-lg font-bold"
                            value={assignFormData.vehicleNumber}
                            onChange={(e) => setAssignFormData(prev => ({ ...prev, vehicleNumber: e.target.value.toUpperCase() }))}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Driver Mobile</label>
                            <input 
                              type="tel" 
                              placeholder="Enter Mobile Number"
                              className="input-field py-4 text-lg font-bold"
                              value={assignFormData.driverMobile}
                              onChange={(e) => setAssignFormData(prev => ({ ...prev, driverMobile: e.target.value }))}
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Fleet Type</label>
                            <select 
                              className="input-field py-4 text-lg font-bold"
                              value={assignFormData.fleetType}
                              onChange={(e) => setAssignFormData(prev => ({ ...prev, fleetType: e.target.value as any }))}
                            >
                              <option>Own</option>
                              <option>Contract</option>
                              <option>Market Hired</option>
                            </select>
                          </div>
                          <div className="space-y-2 col-span-2">
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Vehicle Owner Mobile</label>
                            <input 
                              type="tel" 
                              placeholder="Enter Owner Mobile Number"
                              className="input-field py-4 text-lg font-bold"
                              value={assignFormData.vehicleOwnerMobile}
                              onChange={(e) => setAssignFormData(prev => ({ ...prev, vehicleOwnerMobile: e.target.value }))}
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column - Market Hired Logic */}
                  <div className="space-y-8">
                    {assignFormData.fleetType === 'Market Hired' && (
                      <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
                        <h4 className="inline-block bg-slate-200 px-3 py-1 rounded text-[10px] font-black text-slate-600 uppercase tracking-widest">MARKET HIRED DETAILS</h4>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase ml-1">TRANSPORTER NAME <span className="text-red-500">*</span></label>
                          <select 
                            className="input-field py-4 text-lg font-bold"
                            value={assignFormData.transporterName}
                            onChange={(e) => {
                              const vendor = activeVendors.find(v => v.transporterName === e.target.value);
                              setAssignFormData(prev => ({ ...prev, transporterName: e.target.value }));
                            }}
                          >
                            <option value="">Select Transporter</option>
                            {activeVendors.map(v => (
                              <option key={v.id} value={v.transporterName}>{v.transporterName}</option>
                            ))}
                          </select>
                        </div>
                        
                        <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                          <input 
                            type="checkbox" 
                            id="fixCharge"
                            className="w-6 h-6 text-primary focus:ring-primary border-slate-300 rounded"
                            checked={assignFormData.isFixCharge}
                            onChange={(e) => setAssignFormData(prev => ({ ...prev, isFixCharge: e.target.checked }))}
                          />
                          <label htmlFor="fixCharge" className="text-lg font-bold text-slate-700 cursor-pointer">Fix Charge</label>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          {!assignFormData.isFixCharge && (
                            <div className="space-y-2">
                              <label className="text-xs font-bold text-slate-500 uppercase ml-1">RATE <span className="text-red-500">*</span></label>
                              <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-900 font-bold text-lg">₹</span>
                                <input 
                                  type="number" 
                                  className="input-field pl-9 py-4 text-lg font-bold"
                                  value={assignFormData.rate}
                                  onChange={(e) => setAssignFormData(prev => ({ ...prev, rate: Number(e.target.value) }))}
                                />
                              </div>
                            </div>
                          )}
                          <div className={cn("space-y-2", assignFormData.isFixCharge ? "col-span-2" : "")}>
                            <label className="text-xs font-bold text-slate-500 uppercase ml-1">FREIGHT AMOUNT <span className="text-red-500">*</span></label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-900 font-bold text-lg">₹</span>
                              <input 
                                type="number" 
                                className={cn("input-field pl-9 py-4 text-lg font-bold", !assignFormData.isFixCharge && "bg-slate-50 text-slate-500")}
                                value={assignFormData.freightAmount}
                                onChange={(e) => assignFormData.isFixCharge && setAssignFormData(prev => ({ ...prev, freightAmount: Number(e.target.value) }))}
                                readOnly={!assignFormData.isFixCharge}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
                <button 
                  onClick={handlePostAssign}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-green-600/20"
                >
                  POST
                </button>
                <button 
                  onClick={() => setShowAssignModal(false)}
                  className="px-8 py-4 rounded-2xl font-bold text-red-500 hover:bg-red-50 transition-all"
                >
                  CANCEL
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Cancel Confirmation Modal */}
      <AnimatePresence>
        {showCancelModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-sm bg-white rounded-3xl p-8 text-center space-y-6 shadow-2xl">
              <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
                <AlertCircle size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-800">Cancel Indent?</h3>
                <p className="text-sm text-slate-500">Are you sure you want to cancel this indent? This action cannot be undone.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={confirmCancel} className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-bold transition-all">Yes, Cancel</button>
                <button onClick={() => setShowCancelModal(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 rounded-xl font-bold transition-all">No, Keep it</button>
              </div>
            </motion.div>
          </div>
        )}
        {showCancelTripModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative w-full max-w-sm bg-white rounded-3xl p-8 text-center space-y-6 shadow-2xl">
              <div className="w-16 h-16 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center mx-auto">
                <AlertCircle size={32} />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold text-slate-800">Cancel Trip?</h3>
                <p className="text-sm text-slate-500">Are you sure you want to cancel this trip? It will be moved back to the Indent tab.</p>
              </div>
              <div className="flex gap-3">
                <button onClick={confirmCancelTrip} className="flex-1 bg-orange-600 hover:bg-orange-700 text-white py-3 rounded-xl font-bold transition-all">Yes, Cancel Trip</button>
                <button onClick={() => setShowCancelTripModal(false)} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 rounded-xl font-bold transition-all">No, Keep it</button>
              </div>
            </motion.div>
          </div>
        )}
        {showInvoiceModal && selectedOrder && (
          <InvoiceModal 
            order={selectedOrder} 
            onClose={() => setShowInvoiceModal(false)} 
            onPost={(invoices) => handlePostInvoice(selectedOrder.id, invoices)} 
          />
        )}
        {showCNModal && selectedOrder && (
          <CNModal 
            order={selectedOrder} 
            onClose={() => setShowCNModal(false)} 
            onPost={(cnDetails) => handlePostCN(selectedOrder.id, cnDetails)} 
          />
        )}
        {showEditVehicleModal && selectedOrder && (
          <EditVehicleModal 
            order={selectedOrder} 
            onClose={() => setShowEditVehicleModal(false)} 
            onUpdate={(vehicleData) => handleUpdateVehicle(selectedOrder.id, vehicleData)} 
          />
        )}
        {showTrackingLinkModal && selectedOrder && (
          <TrackingLinkModal 
            order={selectedOrder} 
            onClose={() => setShowTrackingLinkModal(false)} 
          />
        )}
        {showCNPrint && selectedOrderForPrint && (
          <CNPrint 
            order={selectedOrderForPrint} 
            onClose={() => setShowCNPrint(false)} 
          />
        )}
        {showArrivedModal && selectedOrderForAction && (
          <ArrivedModal 
            order={selectedOrderForAction} 
            onClose={() => setShowArrivedModal(false)} 
            onPost={handlePostArrived}
            actionDate={actionDate}
            setActionDate={setActionDate}
            actionTime={actionTime}
            setActionTime={setActionTime}
          />
        )}
        {showUnloadModal && selectedOrderForAction && (
          <UnloadModal 
            order={selectedOrderForAction} 
            onClose={() => setShowUnloadModal(false)} 
            onPost={handlePostUnloaded}
            actionDate={actionDate}
            setActionDate={setActionDate}
            actionTime={actionTime}
            setActionTime={setActionTime}
          />
        )}
        {showRejectModal && selectedOrderForAction && (
          <RejectModal 
            order={selectedOrderForAction} 
            onClose={() => setShowRejectModal(false)} 
            onPost={handlePostReject}
            actionDate={actionDate}
            setActionDate={setActionDate}
            actionTime={actionTime}
            setActionTime={setActionTime}
            reason={rejectReason}
            setReason={setRejectReason}
          />
        )}
        {showPODModal && selectedOrder && (
          <PODModal 
            order={selectedOrder} 
            mode={podModalMode} 
            onClose={() => setShowPODModal(false)} 
            onPost={handlePostPOD}
            onRemove={handleRemovePOD}
          />
        )}
        {showSRNModal && selectedOrder && (
          <SRNModal 
            order={selectedOrder} 
            onClose={() => setShowSRNModal(false)} 
            onPost={handlePostSRN} 
          />
        )}
        {showReIndentConfirmModal && (
          <ReIndentConfirmModal 
            onClose={() => setShowReIndentConfirmModal(false)} 
            onConfirm={handleConfirmReIndent} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-components for Modals ---

function CNPrint({ order, onClose }: { order: Order, onClose: () => void }) {
  const cn = order.cnDetails!;
  const { data: masterData } = useMasterData();
  const carrier = masterData.carrier.find(c => c.name === cn.carrierName);
  const printRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Find party details from master data
  const consignor = masterData.customers.find(c => c.name === cn.consignorName && c.type === 'Consignor');
  const consignee = masterData.customers.find(c => c.name === cn.consigneeName && c.type === 'Consignee - Ship To Party');
  const shipTo = masterData.customers.find(c => c.name === order.shipToParty && c.type === 'Consignee - Ship To Party');

  const totalPackages = order.invoices?.reduce((sum, inv) => sum + (Number(inv.package) || 0), 0) || 0;
  const totalWeight = order.invoices?.reduce((sum, inv) => sum + (Number(inv.weight) || 0), 0) || cn.weight;

  const uomTotals = order.invoices?.reduce((acc, inv) => {
    const uom = inv.uom || 'UNIT';
    acc[uom] = (acc[uom] || 0) + (Number(inv.package) || 0);
    return acc;
  }, {} as Record<string, number>) || {};

  const totalUnitsWithUom = Object.entries(uomTotals)
    .map(([uom, total]) => `${total} ${uom}`)
    .join(', ') || `${totalPackages} UNIT`;

  const formatWeight = (w: number | string) => {
    const num = Number(w);
    if (isNaN(num) || num === 0) return w === 0 ? '0.000' : w;
    return num.toFixed(3);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
    const monthIndex = parseInt(month, 10) - 1;
    return `${day}-${months[monthIndex]}-${year}`;
  };

  const handleDownload = () => {
    if (!printRef.current) return;
    setIsDownloading(true);
    
    const element = printRef.current;
    const opt = {
      margin: 0,
      filename: `CN_${cn.cnNumber}.pdf`,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, logging: false },
      jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
    };

    html2pdf().set(opt).from(element).save().finally(() => {
      setIsDownloading(false);
    });
  };

  const PrintCopy = ({ title }: { title: string }) => (
    <div className="bg-white p-[0.5in] mb-8 print:mb-0 print:p-[0.5in] shadow-lg print:shadow-none" 
         style={{ width: '210mm', minHeight: '297mm', margin: 'auto', fontFamily: 'Arial, sans-serif' }}>
      
      {/* 1. Top Header Section */}
      <div className="flex justify-between items-start mb-6">
        {/* Left Side: Carrier Details */}
        <div className="flex gap-4">
          {carrier?.logo && (
            <img src={carrier.logo} alt="Logo" className="w-16 h-16 object-contain" referrerPolicy="no-referrer" />
          )}
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold uppercase leading-tight">{cn.carrierName}</h1>
            <p className="text-[10px] text-slate-700 leading-tight">{carrier?.address || cn.carrierAddress}</p>
            <p className="text-[10px] text-slate-700 leading-tight">GSTIN: {carrier?.gstin} | PAN: {carrier?.pan}</p>
            <p className="text-[10px] text-slate-700 leading-tight">State: {carrier?.stateName} ({carrier?.stateCode})</p>
            <p className="text-[10px] text-slate-700 leading-tight">Contact: {carrier?.mobile} {carrier?.phone && `| ${carrier.phone}`}</p>
            <p className="text-[10px] text-slate-700 leading-tight">Email: {carrier?.email} | Website: {carrier?.website}</p>
          </div>
        </div>

        {/* Right Side: Copy Label & CN Info */}
        <div className="text-right space-y-2">
          <div className="border-2 border-black px-4 py-1 inline-block">
            <span className="text-sm font-bold uppercase">{title}</span>
          </div>
          <div className="space-y-0.5">
            <p className="text-lg font-bold">CN No: {cn.cnNumber}</p>
            <p className="text-xs font-bold">Date: {formatDate(cn.cnDate)}</p>
            <p className="text-xs mt-2 font-bold uppercase">From: {cn.fromCity}</p>
            <p className="text-xs font-bold uppercase">Destination: {cn.toCity}</p>
          </div>
        </div>
      </div>

      {/* 2. Vehicle Details Section */}
      <table className="w-full border-collapse border border-black mb-4">
        <thead>
          <tr className="bg-slate-50">
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase">Vehicle Number</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase">Driver Mobile</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase">Payment Term</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase">Trip ID</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className="border border-black px-2 py-2 text-sm text-center font-bold">{order.vehicleNumber}</td>
            <td className="border border-black px-2 py-2 text-sm text-center">{order.driverMobile}</td>
            <td className="border border-black px-2 py-2 text-sm text-center uppercase font-bold">{cn.paymentTerm}</td>
            <td className="border border-black px-2 py-2 text-sm text-center">{order.tripId || order.id}</td>
          </tr>
        </tbody>
      </table>

      {/* 3. Party Details Section */}
      <div className="grid grid-cols-3 border border-black mb-4">
        <div className="border-r border-black p-2">
          <h4 className="text-xs font-bold uppercase border-b border-black mb-1 pb-1">Consignor</h4>
          <p className="text-xs font-bold">{cn.consignorName}</p>
          <p className="text-[10px] text-slate-600 leading-tight">{consignor?.address || cn.consignorAddress}</p>
          <p className="text-[10px] font-bold mt-1">GSTIN: {consignor?.gstin || 'N/A'}</p>
        </div>
        <div className="border-r border-black p-2">
          <h4 className="text-xs font-bold uppercase border-b border-black mb-1 pb-1">Consignee</h4>
          <p className="text-xs font-bold">{cn.consigneeName}</p>
          <p className="text-[10px] text-slate-600 leading-tight">{consignee?.address || cn.consigneeAddress}</p>
          <p className="text-[10px] font-bold mt-1">GSTIN: {consignee?.gstin || 'N/A'}</p>
        </div>
        <div className="p-2">
          <h4 className="text-xs font-bold uppercase border-b border-black mb-1 pb-1">Ship To</h4>
          <p className="text-xs font-bold">{order.shipToParty}</p>
          <p className="text-[10px] text-slate-600 leading-tight whitespace-pre-wrap">{shipTo?.address || order.destination}</p>
          <p className="text-[10px] font-bold mt-1">GSTIN: {shipTo?.gstin || 'N/A'}</p>
        </div>
      </div>

      {/* 4. Document & Items Table */}
      <table className="w-full border-collapse border border-black mb-4">
        <thead>
          <tr className="bg-slate-50">
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase w-24">Invoice No</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase w-32">E-waybill No</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-center uppercase w-16">Unit</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-left uppercase">Description of Goods</th>
            <th className="border border-black px-2 py-1 text-xs font-bold text-right uppercase w-24">Weight MT</th>
          </tr>
        </thead>
        <tbody>
          {order.invoices && order.invoices.length > 0 ? (
            order.invoices.map((inv, idx) => (
              <tr key={idx}>
                <td className="border border-black px-2 py-1 text-xs text-center">{inv.invoiceNumber}</td>
                <td className="border border-black px-2 py-1 text-xs text-center">{inv.ewaybill}</td>
                <td className="border border-black px-2 py-1 text-xs text-center">{inv.package}</td>
                <td className="border border-black px-2 py-1 text-xs whitespace-pre-wrap">{inv.material}</td>
                <td className="border border-black px-2 py-1 text-xs text-right font-bold">{inv.weight > 0 ? formatWeight(inv.weight) : 'FTL'}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td className="border border-black px-2 py-1 text-xs text-center">-</td>
              <td className="border border-black px-2 py-1 text-xs text-center">-</td>
              <td className="border border-black px-2 py-1 text-xs text-center">-</td>
              <td className="border border-black px-2 py-1 text-xs">{cn.material}</td>
              <td className="border border-black px-2 py-1 text-xs text-right font-bold">{cn.weight > 0 ? formatWeight(cn.weight) : 'FTL'}</td>
            </tr>
          )}
          {/* Total Row */}
          <tr className="bg-slate-50 font-bold">
            <td colSpan={2} className="border border-black px-2 py-1 text-xs text-right">TOTAL:</td>
            <td className="border border-black px-2 py-1 text-xs text-center">{totalUnitsWithUom}</td>
            <td className="border border-black px-2 py-1 text-xs"></td>
            <td className="border border-black px-2 py-1 text-xs text-right">{totalWeight > 0 ? formatWeight(totalWeight) : 'FTL'}</td>
          </tr>
        </tbody>
      </table>

      {/* 5. Acknowledgement Box */}
      <div className="border border-black mb-4">
        <h4 className="text-xs font-bold uppercase bg-slate-50 border-b border-black px-2 py-1">Acknowledgement</h4>
        <div className="h-20 p-2">
          {/* Blank space for signing */}
        </div>
      </div>

      <div className="flex justify-end mb-4">
        <div className="text-center">
          <p className="text-xs font-bold uppercase">Authorized Signatory</p>
        </div>
      </div>

      {/* 6. Terms & Conditions Section */}
      <div className="mb-4">
        <h4 className="text-[10px] font-bold uppercase mb-1">Terms & Conditions:</h4>
        <p className="text-[9px] text-slate-600 text-justify leading-tight">
          {carrier?.terms || "1. Goods carried at owner's risk. 2. Carrier not responsible for leakage or damage. 3. Disputes subject to Gurgaon jurisdiction. 4. GST payable as per government norms."}
        </p>
      </div>

      {/* 7. Note Line */}
      <div className="text-center border-t border-slate-200 pt-2">
        <p className="text-[10px] font-bold italic">
          Note: "This Lorry Receipt was generated digitally and is to be considered as original."
        </p>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[200] bg-slate-900/90 backdrop-blur-md overflow-y-auto p-8 print:p-0 print:bg-white">
      <div className="max-w-4xl mx-auto mb-8 flex justify-between items-center print:hidden">
        <h2 className="text-2xl font-black text-white uppercase tracking-tight">Consignment Note Print Preview</h2>
        <div className="flex gap-4">
          <button 
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-2xl font-bold hover:bg-secondary transition-all shadow-xl shadow-primary/20 disabled:opacity-50"
          >
            {isDownloading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Download size={20} />
            )}
            {isDownloading ? 'DOWNLOADING...' : 'DOWNLOAD'}
          </button>
          <button 
            onClick={onClose}
            className="bg-white/10 text-white px-6 py-3 rounded-2xl font-bold hover:bg-white/20 transition-all"
          >
            CLOSE
          </button>
        </div>
      </div>

      <div ref={printRef} className="space-y-8 print:space-y-0">
        <PrintCopy title="CONSIGNEE COPY" />
        <div className="print:break-after-page"></div>
        <PrintCopy title="DRIVER COPY" />
        <div className="print:break-after-page"></div>
        <PrintCopy title="CONSIGNOR COPY" />
      </div>
    </div>
  );
}

// --- Sub-components for Modals ---

function InvoiceModal({ order, onClose, onPost }: { order: Order, onClose: () => void, onPost: (invoices: Invoice[]) => void }) {
  const [invoices, setInvoices] = useState<Invoice[]>(order.invoices || [{
    invoiceNumber: '',
    ewaybill: '',
    material: order.material || '',
    package: 0,
    uom: order.uom || '',
    weight: order.dispatchedQty || 0
  }]);

  const addRow = () => {
    setInvoices([...invoices, { invoiceNumber: '', ewaybill: '', material: order.material || '', package: 0, uom: order.uom || '', weight: 0 }]);
  };

  const removeRow = (index: number) => {
    setInvoices(invoices.filter((_, i) => i !== index));
  };

  const handleChange = (index: number, field: keyof Invoice, value: any) => {
    const newInvoices = [...invoices];
    newInvoices[index] = { ...newInvoices[index], [field]: value };
    setInvoices(newInvoices);
  };

  const totalPackage = invoices.reduce((sum, inv) => sum + (Number(inv.package) || 0), 0);
  const totalWeight = invoices.reduce((sum, inv) => sum + (Number(inv.weight) || 0), 0);

  const isWeightUom = (uom: string) => ['MT', 'LTR'].includes(uom?.toUpperCase());
  const isPackageUom = (uom: string) => ['BAG', 'BOX', 'DRUM', 'ROLL', 'PCS'].includes(uom?.toUpperCase());

  const assignedQty = order.indentQty || 0;
  const orderUom = order.uom?.toUpperCase();
  const isWeightType = isWeightUom(orderUom);
  const isPackageType = isPackageUom(orderUom);

  const isQtyValid = !((isWeightType && totalWeight > assignedQty) || (isPackageType && totalPackage > assignedQty));

  const isValid = invoices.every(inv => inv.invoiceNumber && inv.material && Number(inv.package) > 0 && inv.uom) && isQtyValid;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Invoice Entry</h3>
            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Trip ID</span>
                <span className="text-xs font-bold text-slate-700">{order.tripId || 'N/A'}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vehicle</span>
                <span className="text-xs font-bold text-slate-700">{order.vehicleNumber}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ship to Party</span>
                <span className="text-xs font-bold text-slate-700">{order.shipToParty}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</span>
                <span className="text-xs font-bold text-slate-700">{order.route || `${order.from} to ${order.destination}`}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dispatch Qty-UOM</span>
                <span className="text-xs font-bold text-slate-700">
                  {order.cnDetails ? order.cnDetails.weight : (order.indentQty || 0)} {order.cnDetails ? order.cnDetails.uom : order.uom}
                </span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-2xl transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 overflow-y-auto flex-1">
          <table className="w-full border-separate border-spacing-y-2">
            <thead>
              <tr className="text-left">
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice No <span className="text-red-500">*</span></th>
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Ewaybill</th>
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Material <span className="text-red-500">*</span></th>
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Package <span className="text-red-500">*</span></th>
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">UOM <span className="text-red-500">*</span></th>
                <th className="px-4 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv, idx) => (
                <tr key={idx} className="bg-slate-50 rounded-xl overflow-hidden">
                  <td className="p-2">
                    <input 
                      type="text" 
                      value={inv.invoiceNumber} 
                      onChange={(e) => handleChange(idx, 'invoiceNumber', e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                      placeholder="INV-001"
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="text" 
                      value={inv.ewaybill || ''} 
                      onChange={(e) => handleChange(idx, 'ewaybill', e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      placeholder="EWB-123..."
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="text" 
                      value={inv.material} 
                      onChange={(e) => handleChange(idx, 'material', e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    />
                  </td>
                  <td className="p-2">
                    <input 
                      type="number" 
                      value={inv.package || ''} 
                      onChange={(e) => handleChange(idx, 'package', parseFloat(e.target.value) || 0)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                      placeholder="0"
                    />
                  </td>
                  <td className="p-2">
                    <select 
                      value={inv.uom} 
                      onChange={(e) => handleChange(idx, 'uom', e.target.value)}
                      className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none"
                    >
                      <option value="">Select UOM</option>
                      {UOM_OPTIONS.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-2 text-center">
                    {invoices.length > 1 && (
                      <button onClick={() => removeRow(idx)} className="text-red-500 hover:bg-red-50 p-3 rounded-xl transition-all">
                        <X size={20} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100/50 rounded-xl">
                <td colSpan={3} className="px-6 py-4 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Total</td>
                <td className="px-4 py-4 text-sm font-black text-slate-800">{totalPackage} {invoices[0]?.uom || ''}</td>
                <td className="px-4 py-4 text-sm font-black text-slate-800">
                  {order.cnDetails ? order.cnDetails.weight : (order.indentQty || 0)} {order.cnDetails ? order.cnDetails.uom : order.uom}
                </td>
                <td></td>
              </tr>
            </tfoot>
          </table>
          <button 
            onClick={addRow}
            className="mt-6 flex items-center gap-2 text-primary font-black uppercase tracking-widest text-xs hover:opacity-70 transition-all"
          >
            <Plus size={16} /> Add Row
          </button>

          {!isQtyValid && (
            <div className="mt-6 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
              <AlertCircle size={20} />
              <p className="text-sm font-bold">
                Total {isWeightType ? 'Weight' : 'Package'} ({isWeightType ? totalWeight : totalPackage}) cannot exceed Assigned Quantity ({assignedQty})
              </p>
            </div>
          )}
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all"
          >
            CANCEL
          </button>
          <button 
            onClick={() => onPost(invoices)}
            disabled={!isValid}
            className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
          >
            POST INVOICE
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function TrackingLinkModal({ order, onClose }: { order: Order, onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const trackingLink = order.trackingLink || `https://sikkaind.com/track/${order.vehicleNumber || ''}`;

  const handleCopy = () => {
    navigator.clipboard.writeText(trackingLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden p-8 space-y-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Tracking Link</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 break-all">
            <p className="text-sm font-medium text-slate-600 leading-relaxed">
              {trackingLink}
            </p>
          </div>

          <button 
            onClick={handleCopy}
            className={`w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg ${
              copied 
                ? 'bg-green-500 text-white shadow-green-200' 
                : 'bg-primary text-white shadow-primary/20 hover:bg-secondary'
            }`}
          >
            {copied ? (
              <>
                <Check size={18} /> COPIED!
              </>
            ) : (
              <>
                <Copy size={18} /> COPY LINK
              </>
            )}
          </button>
          
          <a 
            href={trackingLink} 
            target="_blank" 
            rel="noreferrer"
            className="w-full py-4 rounded-2xl font-bold text-primary border border-primary/20 flex items-center justify-center gap-2 hover:bg-primary/5 transition-all"
          >
            <ExternalLink size={18} /> OPEN IN NEW TAB
          </a>
        </div>
      </motion.div>
    </div>
  );
}

function CNModal({ order, onClose, onPost }: { order: Order, onClose: () => void, onPost: (cnDetails: CNDetails) => void }) {
  const { data: masterData } = useMasterData();
  const totalPackages = order.invoices?.reduce((sum, inv) => sum + (Number(inv.package) || 0), 0) || 0;
  const invoiceNumbers = order.invoices?.map(i => i.invoiceNumber).join(', ') || 'N/A';

  const filteredCarriers = useMemo(() => {
    // Filter carriers by order plant
    return masterData.carrier.filter(c => c.plant === order.plant);
  }, [masterData.carrier, order.plant]);

  const [formData, setFormData] = useState<CNDetails>(() => {
    const defaultCarrier = filteredCarriers[0];
    return order.cnDetails || {
      cnNumber: `CN-${Math.floor(1000 + Math.random() * 9000)}`,
      cnDate: new Date().toISOString().split('T')[0],
      paymentTerm: 'Paid',
      carrierName: defaultCarrier?.name || order.transporterName || '',
      carrierAddress: defaultCarrier?.address || '',
      consignorName: order.consignor || '',
      consignorAddress: '',
      consigneeName: order.consignee || '',
      consigneeAddress: '',
      fromCity: order.from || '',
      toCity: order.destination || '',
      material: order.material || '',
      weight: order.dispatchedQty || 0,
      uom: order.uom || '',
      freightAmount: order.freightAmount || 0,
      gstPaidBy: 'Consignor'
    };
  });

  const isValid = formData.cnNumber && formData.carrierName && formData.cnDate && formData.paymentTerm;

  const handleCarrierChange = (name: string) => {
    const carrier = filteredCarriers.find(c => c.name === name);
    setFormData({
      ...formData,
      carrierName: name,
      carrierAddress: carrier?.address || ''
    });
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[95vh]"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <span className="px-3 py-1 bg-primary/10 text-primary text-[10px] font-black uppercase tracking-widest rounded-full">
                Plant: {order.plant}
              </span>
              <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Consignment Note (CN) Entry</h3>
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3 mt-3">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Consignor</span>
                <span className="text-xs font-bold text-slate-700">{order.consignor}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Consignee</span>
                <span className="text-xs font-bold text-slate-700">{order.consignee}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ship to Party</span>
                <span className="text-xs font-bold text-slate-700">{order.shipToParty}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Invoice Number</span>
                <span className="text-xs font-bold text-slate-700">{invoiceNumbers}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Material</span>
                <span className="text-xs font-bold text-slate-700">{order.material}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</span>
                <span className="text-xs font-bold text-slate-700">{order.route || `${order.from} to ${order.destination}`}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dispatch Qty-UOM</span>
                <span className="text-xs font-bold text-slate-700">{order.dispatchedQty} {order.uom}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Packages</span>
                <span className="text-xs font-bold text-slate-700">{totalPackages}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-2xl transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-slate-50 p-8 rounded-3xl border border-slate-100">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">CN NUMBER <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                value={formData.cnNumber} 
                onChange={(e) => setFormData({...formData, cnNumber: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-lg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">CN DATE <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                value={formData.cnDate} 
                onChange={(e) => setFormData({...formData, cnDate: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">PAYMENT TERM <span className="text-red-500">*</span></label>
              <select 
                value={formData.paymentTerm} 
                onChange={(e) => setFormData({...formData, paymentTerm: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                <option value="Paid">Paid</option>
                <option value="To Pay">To Pay</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">CARRIER <span className="text-red-500">*</span></label>
              <select 
                value={formData.carrierName} 
                onChange={(e) => handleCarrierChange(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                <option value="">Select Carrier</option>
                {filteredCarriers.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">UOM</label>
              <select 
                value={formData.uom} 
                onChange={(e) => setFormData({...formData, uom: e.target.value})}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              >
                <option value="">Select UOM</option>
                {UOM_OPTIONS.map(option => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all"
          >
            CANCEL
          </button>
          <button 
            onClick={() => onPost(formData)}
            disabled={!isValid}
            className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
          >
            POST CN
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function ArrivedModal({ order, onClose, onPost, actionDate, setActionDate, actionTime, setActionTime }: { 
  order: Order, 
  onClose: () => void, 
  onPost: () => void,
  actionDate: string,
  setActionDate: (date: string) => void,
  actionTime: string,
  setActionTime: (time: string) => void
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Vehicle Arrival Confirmation</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Plant</p>
              <p className="text-sm font-bold text-slate-700">{order.plant}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vehicle Number</p>
              <p className="text-sm font-bold text-slate-700">{order.vehicleNumber}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ship to Party</p>
              <p className="text-sm font-bold text-slate-700">{order.shipToParty || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</p>
              <p className="text-sm font-bold text-slate-700">{order.from} → {order.destination}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CN Number</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.cnNumber || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Qty-UOM</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.weight || order.indentQty} {order.cnDetails?.uom || order.uom}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Arrived Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                value={actionDate} 
                onChange={(e) => setActionDate(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Arrived Time <span className="text-red-500">*</span></label>
              <input 
                type="time" 
                value={actionTime} 
                onChange={(e) => setActionTime(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
          <button onClick={onPost} className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary transition-all shadow-lg shadow-primary/20">POST</button>
        </div>
      </motion.div>
    </div>
  );
}

function UnloadModal({ order, onClose, onPost, actionDate, setActionDate, actionTime, setActionTime }: { 
  order: Order, 
  onClose: () => void, 
  onPost: () => void,
  actionDate: string,
  setActionDate: (date: string) => void,
  actionTime: string,
  setActionTime: (time: string) => void
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Vehicle Unload Confirmation</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Plant</p>
              <p className="text-sm font-bold text-slate-700">{order.plant}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vehicle Number</p>
              <p className="text-sm font-bold text-slate-700">{order.vehicleNumber}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ship to Party</p>
              <p className="text-sm font-bold text-slate-700">{order.shipToParty || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</p>
              <p className="text-sm font-bold text-slate-700">{order.from} → {order.destination}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CN Number</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.cnNumber || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Qty-UOM</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.weight || order.indentQty} {order.cnDetails?.uom || order.uom}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Unload Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                value={actionDate} 
                onChange={(e) => setActionDate(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Unload Time <span className="text-red-500">*</span></label>
              <input 
                type="time" 
                value={actionTime} 
                onChange={(e) => setActionTime(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
          <button onClick={onPost} className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary transition-all shadow-lg shadow-primary/20">POST</button>
        </div>
      </motion.div>
    </div>
  );
}

function RejectModal({ order, onClose, onPost, actionDate, setActionDate, actionTime, setActionTime, reason, setReason }: { 
  order: Order, 
  onClose: () => void, 
  onPost: () => void,
  actionDate: string,
  setActionDate: (date: string) => void,
  actionTime: string,
  setActionTime: (time: string) => void,
  reason: string,
  setReason: (reason: string) => void
}) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Vehicle Rejection Confirmation</h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="grid grid-cols-2 gap-4 bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Plant</p>
              <p className="text-sm font-bold text-slate-700">{order.plant}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vehicle Number</p>
              <p className="text-sm font-bold text-slate-700">{order.vehicleNumber}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Ship to Party</p>
              <p className="text-sm font-bold text-slate-700">{order.shipToParty || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Route</p>
              <p className="text-sm font-bold text-slate-700">{order.from} → {order.destination}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CN Number</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.cnNumber || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Qty-UOM</p>
              <p className="text-sm font-bold text-slate-700">{order.cnDetails?.weight || order.indentQty} {order.cnDetails?.uom || order.uom}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Unload Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                value={actionDate} 
                onChange={(e) => setActionDate(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">Unload Time <span className="text-red-500">*</span></label>
              <input 
                type="time" 
                value={actionTime} 
                onChange={(e) => setActionTime(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Reason for reject <span className="text-red-500">*</span></label>
            <textarea 
              value={reason} 
              onChange={(e) => setReason(e.target.value)}
              placeholder="Enter reason for rejection (max 30 words)..."
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-medium h-24 resize-none"
            />
            <p className="text-[10px] text-slate-400 text-right font-bold uppercase tracking-widest">
              {reason.trim().split(/\s+/).filter(Boolean).length} / 30 words
            </p>
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
          <button 
            onClick={onPost} 
            disabled={!reason.trim()}
            className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
          >
            POST
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function PODModal({ 
  order, 
  mode, 
  onClose, 
  onPost, 
  onRemove 
}: { 
  order: Order, 
  mode: 'upload' | 'view' | 'update', 
  onClose: () => void, 
  onPost: (url: string, fileName: string) => void,
  onRemove: () => void
}) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    // Validation
    const validTypes = ['image/jpeg', 'image/png', 'application/pdf'];
    if (!validTypes.includes(selectedFile.type)) {
      setError('Only Image (JPG, PNG) and PDF formats are allowed.');
      return;
    }

    const minSize = 50 * 1024; // 50 KB
    const maxSize = 2 * 1024 * 1024; // 2 MB

    if (selectedFile.size < minSize) {
      setError('File size must be at least 50 KB.');
      return;
    }

    if (selectedFile.size > maxSize) {
      setError('File size must not exceed 2 MB.');
      return;
    }

    setError(null);
    setFile(selectedFile);
  };

  const handleUpload = () => {
    if (!file) return;
    // In a real app, we'd upload to a server/storage and get a URL
    // For now, we'll simulate it with a local URL
    const fakeUrl = URL.createObjectURL(file);
    onPost(fakeUrl, file.name);
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-y-auto">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden"
      >
        <div className="px-8 py-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
              {mode === 'upload' ? 'Upload POD' : mode === 'view' ? 'View POD' : 'Update POD'}
            </h2>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Trip ID: {order.tripId || order.id}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-400 transition-all"><X size={20} /></button>
        </div>

        <div className="p-8 space-y-6">
          {mode === 'view' || mode === 'update' ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-primary/10 rounded-xl text-primary">
                    <File size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-800">{order.podFileName || 'POD Document'}</p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Uploaded Document</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <a 
                    href={order.podUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="p-2 hover:bg-primary/10 rounded-lg text-primary transition-all"
                    title="Open in new tab"
                  >
                    <ExternalLink size={18} />
                  </a>
                  {mode === 'update' && (
                    <button 
                      onClick={onRemove}
                      className="p-2 hover:bg-red-100 rounded-lg text-red-600 transition-all"
                      title="Remove POD"
                    >
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              </div>
              
              {/* Preview if image */}
              {order.podUrl && (order.podFileName?.toLowerCase().endsWith('.jpg') || order.podFileName?.toLowerCase().endsWith('.png') || order.podFileName?.toLowerCase().endsWith('.jpeg')) && (
                <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-100 flex items-center justify-center min-h-[200px]">
                  <img src={order.podUrl} alt="POD Preview" className="max-w-full max-h-[400px] object-contain" />
                </div>
              )}
              
              {/* PDF Message */}
              {order.podFileName?.toLowerCase().endsWith('.pdf') && (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-slate-500 font-medium">PDF Document - Click the open icon to view</p>
                </div>
              )}
            </div>
          ) : null}

          {mode === 'upload' && (
            <div className="space-y-6">
              <div 
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "p-12 border-2 border-dashed rounded-[2rem] flex flex-col items-center justify-center gap-4 cursor-pointer transition-all",
                  file ? "border-primary bg-primary/5" : "border-slate-200 hover:border-primary hover:bg-slate-50"
                )}
              >
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileChange} 
                  className="hidden" 
                  accept=".jpg,.jpeg,.png,.pdf"
                />
                <div className={cn(
                  "w-16 h-16 rounded-full flex items-center justify-center transition-all",
                  file ? "bg-primary text-white" : "bg-slate-100 text-slate-400"
                )}>
                  {file ? <Check size={32} /> : <FilePlus size={32} />}
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-slate-800">{file ? file.name : 'Click to select POD'}</p>
                  <p className="text-sm text-slate-500">Supported: JPG, PNG, PDF (50KB - 2MB)</p>
                </div>
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
                  <AlertCircle size={20} />
                  <p className="text-sm font-bold">{error}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">
            {mode === 'view' ? 'CLOSE' : 'CANCEL'}
          </button>
          {mode === 'upload' && (
            <button 
              onClick={handleUpload} 
              disabled={!file || !!error}
              className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary disabled:opacity-50 transition-all shadow-lg shadow-primary/20"
            >
              UPLOAD & CLOSE TRIP
            </button>
          )}
        </div>
      </motion.div>
    </div>
  );
}

function EditVehicleModal({ order, onClose, onUpdate }: { order: Order, onClose: () => void, onUpdate: (data: any) => void }) {
  const [formData, setFormData] = useState({
    vehicleNumber: order.vehicleNumber || '',
    driverMobile: order.driverMobile || '',
    vehicleOwnerMobile: order.vehicleOwnerMobile || '',
    fleetType: order.fleetType || 'Own'
  });

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <div>
            <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight">Edit Vehicle</h3>
            <div className="flex gap-4 mt-1">
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Current Vehicle</span>
                <span className="text-xs font-bold text-slate-700">{order.vehicleNumber}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Route</span>
                <span className="text-xs font-bold text-slate-700">{order.route || `${order.from} to ${order.destination}`}</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-slate-100 rounded-2xl transition-colors text-slate-400">
            <X size={24} />
          </button>
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">NEW VEHICLE NUMBER <span className="text-red-500">*</span></label>
            <input 
              type="text" 
              value={formData.vehicleNumber} 
              onChange={(e) => setFormData({...formData, vehicleNumber: e.target.value.toUpperCase()})}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold text-xl"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">DRIVER MOBILE <span className="text-red-500">*</span></label>
            <input 
              type="tel" 
              value={formData.driverMobile} 
              onChange={(e) => setFormData({...formData, driverMobile: e.target.value})}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
            />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">VEHICLE OWNER MOBILE</label>
            <input 
              type="tel" 
              value={formData.vehicleOwnerMobile} 
              onChange={(e) => setFormData({...formData, vehicleOwnerMobile: e.target.value})}
              className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
            />
          </div>
        </div>

        <div className="px-8 py-6 bg-slate-50 border-t border-slate-100 flex justify-end gap-4">
          <button 
            onClick={onClose}
            className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all"
          >
            CANCEL
          </button>
          <button 
            onClick={() => onUpdate(formData)}
            className="px-12 py-4 bg-primary text-white rounded-2xl font-bold hover:bg-secondary transition-all shadow-lg shadow-primary/20"
          >
            UPDATE
          </button>
        </div>
      </motion.div>
    </div>
  );
}

function SRNModal({ order, onClose, onPost }: { 
  order: Order, 
  onClose: () => void, 
  onPost: (srnNumber: string, srnDate: string) => void 
}) {
  const [srnNumber, setSrnNumber] = useState('');
  const [srnDate, setSrnDate] = useState(new Date().toISOString().split('T')[0]);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-0 md:p-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        exit={{ opacity: 0, scale: 0.95, y: 20 }} 
        className="relative w-full h-full md:h-auto md:max-w-2xl bg-white md:rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="p-6 md:p-8 border-b border-slate-100 bg-slate-50">
          <div className="flex justify-between items-start mb-6">
            <h3 className="text-xl md:text-2xl font-bold text-slate-800">SRN Details</h3>
            <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors"><X size={20} /></button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Plant</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.plant}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consignor</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.consignor}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Consignee</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.consignee}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ship to Party</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.shipToParty || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vehicle Number</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.vehicleNumber || '-'}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Route</p>
              <p className="text-xs md:text-sm font-bold text-slate-800">{order.from} → {order.destination}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Dispatch Qty</p>
              <p className="text-xs md:text-sm font-bold text-primary">{order.indentQty || order.dispatchedQty} {order.uom}</p>
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-6 flex-1 overflow-y-auto">
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">SRN Number <span className="text-red-500">*</span></label>
              <input 
                type="text" 
                placeholder="Enter SRN Number"
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                value={srnNumber}
                onChange={(e) => setSrnNumber(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase ml-1">SRN Date <span className="text-red-500">*</span></label>
              <input 
                type="date" 
                className="w-full px-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary outline-none font-bold"
                value={srnDate}
                onChange={(e) => setSrnDate(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="p-6 md:p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={() => onPost(srnNumber, srnDate)} 
            disabled={!srnNumber.trim() || !srnDate}
            className="flex-1 bg-primary hover:bg-secondary text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            POST
          </button>
          <button onClick={onClose} className="px-8 py-4 rounded-2xl font-bold text-slate-500 hover:bg-slate-200 transition-all">CANCEL</button>
        </div>
      </motion.div>
    </div>
  );
}

function ReIndentConfirmModal({ onClose, onConfirm }: { onClose: () => void, onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" />
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }} 
        animate={{ opacity: 1, scale: 1 }} 
        exit={{ opacity: 0, scale: 0.95 }} 
        className="relative w-full max-w-sm bg-white rounded-3xl p-8 text-center space-y-6 shadow-2xl"
      >
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-500 flex items-center justify-center mx-auto">
          <RotateCcw size={32} />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold text-slate-800">Re-Indent?</h3>
          <p className="text-sm text-slate-500">Are you sure for re-indent?</p>
        </div>
        <div className="flex gap-3">
          <button onClick={onConfirm} className="flex-1 bg-amber-600 hover:bg-amber-700 text-white py-3 rounded-xl font-bold transition-all">Yes</button>
          <button onClick={onClose} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 py-3 rounded-xl font-bold transition-all">No</button>
        </div>
      </motion.div>
    </div>
  );
}
