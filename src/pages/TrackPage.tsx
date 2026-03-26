import React, { useState, useMemo, useEffect } from 'react';
import { Search, Package, MapPin, Clock, CheckCircle2, Circle, ArrowRight, Truck, Info, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatTrackTime } from '@/utils';
import { useOrders } from '@/context/OrderContext';
import { Order } from '@/types';

export default function TrackPage() {
  const { orders } = useOrders();
  const [trackingId, setTrackingId] = useState('');
  const [isTracking, setIsTracking] = useState(false);
  const [result, setResult] = useState<Order | null>(null);
  const [animationStep, setAnimationStep] = useState(0);
  const [isReturning, setIsReturning] = useState(false);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingId) return;

    setIsTracking(true);
    
    // Search for order by Trip ID or CN Number
    const foundOrder = orders.find(o => 
      o.tripId?.toLowerCase() === trackingId.toLowerCase() || 
      o.id.toLowerCase() === trackingId.toLowerCase() ||
      o.cnDetails?.cnNumber?.toLowerCase() === trackingId.toLowerCase()
    );

    setTimeout(() => {
      setResult(foundOrder || null);
      setIsTracking(false);
      setAnimationStep(0);
      setIsReturning(false);
    }, 800);
  };

  const steps = [
    { id: 'Assigned', label: 'Assigned', status: ['Indent', 'Loading'] },
    { id: 'Gate Out', label: 'Gate Out', status: ['In-Transit'] },
    { id: 'In-Transit', label: 'In-Transit', status: ['In-Transit'] },
    { id: 'Arrived', label: 'Arrived', status: ['Unloading', 'POD Pending'] },
    { id: 'Unload', label: 'Unload', status: ['Closed'] }
  ];

  const currentStepIndex = useMemo(() => {
    if (!result) return -1;
    if (result.status === 'Rejection') return 4; // Last step is Reject
    
    const index = steps.findIndex(s => s.status.includes(result.status));
    if (result.status === 'Closed') return 4;
    if (result.status === 'POD Pending' || result.status === 'Unloading') return 3;
    if (result.status === 'In-Transit') return 2;
    if (result.status === 'Loading') return 1;
    if (result.status === 'Indent' || result.status === 'Open Order') return 0;
    
    return index !== -1 ? index : 0;
  }, [result]);

  useEffect(() => {
    if (result && currentStepIndex >= 0) {
      let step = 0;
      const interval = setInterval(() => {
        if (step < currentStepIndex) {
          step++;
          setAnimationStep(step);
        } else {
          clearInterval(interval);
          // If rejection, start return animation after reaching the end
          if (result.status === 'Rejection') {
            setTimeout(() => {
              setIsReturning(true);
              let returnStep = currentStepIndex;
              const returnInterval = setInterval(() => {
                if (returnStep > 0) {
                  returnStep--;
                  setAnimationStep(returnStep);
                } else {
                  clearInterval(returnInterval);
                }
              }, 2000);
            }, 2000);
          }
        }
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [result, currentStepIndex]);

  return (
    <div className="min-h-[70vh] bg-slate-50 py-12">
      <div className="container mx-auto px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8 space-y-2">
            <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tight">Track Consignment</h1>
            <p className="text-slate-500 font-medium italic">Enter Trip ID or CN Number for real-time tracking</p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-6 mb-8">
            <form onSubmit={handleTrack} className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
                <input 
                  type="text" 
                  placeholder="Enter Trip ID or CN Number..."
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border-none bg-slate-50 focus:ring-2 focus:ring-primary outline-none transition-all text-lg font-bold"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                />
              </div>
              <button 
                type="submit"
                disabled={isTracking}
                className="bg-primary hover:bg-secondary text-white px-10 py-4 rounded-2xl font-black text-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-primary/20"
              >
                {isTracking ? 'TRACKING...' : 'TRACK NOW'}
                {!isTracking && <ArrowRight size={20} />}
              </button>
            </form>
          </div>

          {result && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Top Header Grid */}
              <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-y-8 gap-x-4">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Trip ID</p>
                    <p className="text-lg font-black text-slate-800">{result.tripId || result.id}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">CN Number</p>
                    <p className="text-lg font-black text-slate-800">{result.cnDetails?.cnNumber || '-'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Consignor</p>
                    <p className="text-sm font-bold text-slate-600 truncate">{result.consignor}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Consignee</p>
                    <p className="text-sm font-bold text-slate-600 truncate">{result.consignee}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Ship to Party</p>
                    <p className="text-sm font-bold text-slate-600 truncate">{result.shipToParty}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Route</p>
                    <p className="text-sm font-bold text-slate-600">{result.route || `${result.from} to ${result.destination}`}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Dispatch Qty-UOM</p>
                    <p className="text-lg font-black text-slate-800">{result.dispatchedQty || result.quantity} {result.uom}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Carrier Name</p>
                    <p className="text-sm font-bold text-slate-600 truncate">{result.cnDetails?.carrierName || result.transporterName || '-'}</p>
                  </div>
                </div>
              </div>

              {/* 3D Visual / Animation Section */}
              <div className="bg-slate-900 rounded-[40px] p-12 relative overflow-hidden min-h-[400px] flex flex-col justify-center shadow-2xl">
                {/* Background Grid/Road Effect */}
                <div className="absolute inset-0 opacity-10 pointer-events-none" 
                     style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '40px 40px' }} />
                
                {/* Status Line */}
                <div className="relative w-full h-2 bg-slate-800 rounded-full mb-24">
                  {/* Progress Fill */}
                  <motion.div 
                    className="absolute left-0 top-0 h-full bg-primary rounded-full shadow-[0_0_20px_rgba(var(--primary-rgb),0.5)]"
                    initial={{ width: '0%' }}
                    animate={{ width: `${(animationStep / (steps.length - 1)) * 100}%` }}
                    transition={{ duration: 2, ease: "linear" }}
                  />

                  {/* Truck Icon */}
                  <motion.div 
                    className="absolute top-1/2 -translate-y-1/2 z-20"
                    initial={{ left: '0%' }}
                    animate={{ 
                      left: `${(animationStep / (steps.length - 1)) * 100}%`,
                      scaleX: isReturning ? -1 : 1
                    }}
                    transition={{ duration: 2, ease: "linear" }}
                  >
                    <div className="relative -translate-x-1/2">
                      <div className="bg-primary p-3 rounded-2xl shadow-2xl shadow-primary/50 border-4 border-slate-900">
                        <Truck size={32} className="text-white" />
                      </div>
                      {/* Glow Effect */}
                      <div className="absolute inset-0 bg-primary blur-xl opacity-20 -z-10" />
                    </div>
                  </motion.div>

                  {/* Steps */}
                  <div className="absolute inset-0 flex justify-between items-center px-0">
                    {steps.map((step, i) => {
                      const isCompleted = animationStep >= i;
                      const isLast = i === steps.length - 1;
                      const isReject = isLast && result.status === 'Rejection';
                      
                      return (
                        <div key={i} className="relative flex flex-col items-center">
                          <div className={cn(
                            "w-6 h-6 rounded-full border-4 border-slate-900 z-10 transition-all duration-500",
                            isCompleted ? "bg-primary scale-125" : "bg-slate-700"
                          )} />
                          
                          <div className="absolute top-10 flex flex-col items-center text-center min-w-[120px]">
                            <p className={cn(
                              "text-xs font-black uppercase tracking-widest mb-1",
                              isCompleted ? "text-white" : "text-slate-500",
                              isReject && "text-red-500"
                            )}>
                              {isReject ? 'Reject' : step.label}
                            </p>
                            {isCompleted && (
                              <p className="text-[9px] font-bold text-slate-400">
                                {formatTrackTime(result.timestamp || new Date().toISOString())}
                              </p>
                            )}
                            {isReject && result.rejectReason && (
                              <p className="text-[10px] font-bold text-red-400 mt-2 bg-red-500/10 px-2 py-1 rounded-lg border border-red-500/20">
                                {result.rejectReason}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Rejection Message */}
                {result.status === 'Rejection' && (
                  <motion.div 
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-12 flex items-center justify-center"
                  >
                    <div className="bg-red-500/10 border border-red-500/20 px-6 py-3 rounded-2xl flex items-center gap-3">
                      <AlertCircle className="text-red-500" size={20} />
                      <p className="text-red-500 font-black uppercase tracking-widest text-sm">Shipment Reject</p>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Info Banner */}
              <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex items-start gap-3">
                <Info className="text-blue-500 shrink-0 mt-0.5" size={18} />
                <p className="text-sm text-blue-700 font-medium">
                  Tracking information is updated every 15 minutes. For urgent queries, please contact our support team.
                </p>
              </div>
            </motion.div>
          )}

          {!result && trackingId && !isTracking && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 bg-white rounded-3xl border border-dashed border-slate-200"
            >
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
                <Search size={32} />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">No Consignment Found</h3>
              <p className="text-slate-500">We couldn't find any shipment matching "{trackingId}". Please check the ID and try again.</p>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
