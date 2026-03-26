import React, { useState, useRef, useMemo } from 'react';
import { useGPS } from '@/context/GPSContext';
import { Plus, Trash2, Edit2, Save, X, Truck, Upload, Globe, Check, RefreshCcw } from 'lucide-react';
import { motion } from 'motion/react';

export default function GPSSettings() {
  const { gpsData, iconSettings, addIconSetting, removeIconSetting, updateIconSetting, globalIconUrl, setGlobalIconUrl, resetToMockData } = useGPS();
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const globalFileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    vehicleNumber: '',
    iconUrl: ''
  });

  // Get list of vehicles that don't have a specific icon yet
  const availableVehicles = useMemo(() => {
    const configuredVehicles = new Set(iconSettings.map(s => s.vehicleNumber));
    return gpsData.filter(v => !configuredVehicles.has(v.vehicleNumber));
  }, [gpsData, iconSettings]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, isGlobal = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      if (isGlobal) {
        setGlobalIconUrl(base64String);
      } else {
        setFormData(prev => ({ ...prev, iconUrl: base64String }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAdd = () => {
    if (!formData.vehicleNumber || !formData.iconUrl) return;
    addIconSetting(formData);
    setFormData({ vehicleNumber: '', iconUrl: '' });
    setIsAdding(false);
  };

  const handleUpdate = (id: string) => {
    if (!formData.vehicleNumber || !formData.iconUrl) return;
    updateIconSetting({ id, ...formData });
    setEditingId(null);
    setFormData({ vehicleNumber: '', iconUrl: '' });
  };

  const startEditing = (setting: any) => {
    setEditingId(setting.id);
    setFormData({ vehicleNumber: setting.vehicleNumber, iconUrl: setting.iconUrl });
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black text-slate-800 uppercase tracking-tight">GPS Settings</h2>
          <p className="text-slate-500 text-sm font-medium">Configure vehicle icons and global settings</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={resetToMockData}
            className="flex items-center gap-2 px-6 py-3 border border-red-200 text-red-600 font-bold rounded-2xl hover:bg-red-50 transition-all"
          >
            <RefreshCcw size={20} /> Reset Data
          </button>
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-primary hover:bg-secondary text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20"
          >
            <Plus size={20} /> Add Vehicle Icon
          </button>
        </div>
      </div>

      {/* Global Icon Setting */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-4 bg-slate-50 rounded-3xl text-primary">
              <Globe size={32} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Global Vehicle Icon</h3>
              <p className="text-slate-500 text-sm font-medium">This icon will be used for all vehicles unless a specific icon is set.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {globalIconUrl && (
              <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 overflow-hidden p-2 relative group">
                <img src={globalIconUrl} alt="Global Icon" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                <button 
                  onClick={() => setGlobalIconUrl(null)}
                  className="absolute inset-0 bg-red-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}
            <input 
              type="file" 
              ref={globalFileInputRef} 
              onChange={(e) => handleFileUpload(e, true)} 
              className="hidden" 
              accept="image/*"
            />
            <button 
              onClick={() => globalFileInputRef.current?.click()}
              className="flex items-center gap-2 px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-2xl transition-all"
            >
              <Upload size={18} />
              {globalIconUrl ? 'Change Global Icon' : 'Upload Global Icon'}
            </button>
          </div>
        </div>
      </div>

      {/* Vehicles using Global Icon Summary */}
      <div className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-200">
        <div className="flex items-center gap-4 mb-6">
          <div className="p-3 bg-white rounded-2xl text-primary shadow-sm">
            <Truck size={24} />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Active Vehicles Status</h3>
            <p className="text-xs text-slate-500 font-medium">Overview of vehicles using global vs specific icons.</p>
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Vehicles</p>
            <p className="text-2xl font-black text-slate-800">{gpsData.length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Specific Icons</p>
            <p className="text-2xl font-black text-primary">{iconSettings.length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Global Icon</p>
            <p className="text-2xl font-black text-amber-500">{gpsData.length - iconSettings.length}</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Global Icon URL</p>
            <p className="text-xs font-bold text-slate-600 truncate">{globalIconUrl ? 'Configured' : 'Not Set'}</p>
          </div>
        </div>

        {availableVehicles.length > 0 && (
          <div className="mt-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Vehicles using Global Icon</p>
            <div className="flex flex-wrap gap-2">
              {availableVehicles.map(v => (
                <div key={v.vehicleNumber} className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-600 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-amber-400" />
                  {v.vehicleNumber}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {isAdding && (
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-8 rounded-[2.5rem] shadow-2xl border border-slate-100 space-y-6"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">New Vehicle Icon</h3>
            <button onClick={() => setIsAdding(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-full"><X size={20} /></button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vehicle Number</label>
              <select 
                value={formData.vehicleNumber}
                onChange={e => setFormData({ ...formData, vehicleNumber: e.target.value })}
                className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary outline-none font-bold text-lg appearance-none cursor-pointer"
              >
                <option value="" disabled>Select a Vehicle</option>
                {gpsData.map(v => (
                  <option key={v.vehicleNumber} value={v.vehicleNumber}>
                    {v.vehicleNumber} {iconSettings.find(s => s.vehicleNumber === v.vehicleNumber) ? '(Icon Set)' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Icon Source</label>
              <div className="flex gap-3">
                <input 
                  type="text"
                  value={formData.iconUrl.startsWith('data:') ? 'File Uploaded' : formData.iconUrl}
                  onChange={e => setFormData({ ...formData, iconUrl: e.target.value })}
                  className="flex-1 px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-primary outline-none font-medium"
                  placeholder="Paste URL or upload file"
                  disabled={formData.iconUrl.startsWith('data:')}
                />
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={(e) => handleFileUpload(e)} 
                  className="hidden" 
                  accept="image/*"
                />
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl transition-all"
                  title="Upload Image"
                >
                  <Upload size={24} />
                </button>
                {formData.iconUrl.startsWith('data:') && (
                  <button 
                    onClick={() => setFormData(prev => ({ ...prev, iconUrl: '' }))}
                    className="p-4 bg-red-50 hover:bg-red-100 text-red-500 rounded-2xl transition-all"
                    title="Clear Upload"
                  >
                    <Trash2 size={24} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {formData.iconUrl && (
            <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center border border-slate-200 overflow-hidden p-1">
                <img src={formData.iconUrl} alt="Preview" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
              </div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Icon Preview</span>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setIsAdding(false)} className="px-8 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-2xl transition-all">Cancel</button>
            <button onClick={handleAdd} className="px-8 py-3 bg-primary text-white font-bold rounded-2xl hover:bg-secondary transition-all shadow-lg shadow-primary/20">Save Setting</button>
          </div>
        </motion.div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {iconSettings.map(setting => (
          <div key={setting.id} className="bg-white p-6 rounded-[2rem] shadow-md border border-slate-100 hover:shadow-xl transition-all group relative overflow-hidden">
            {editingId === setting.id ? (
              <div className="space-y-4">
                <select 
                  value={formData.vehicleNumber}
                  onChange={e => setFormData({ ...formData, vehicleNumber: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold appearance-none cursor-pointer"
                >
                  <option value="" disabled>Select Vehicle</option>
                  {gpsData.map(v => (
                    <option key={v.vehicleNumber} value={v.vehicleNumber}>{v.vehicleNumber}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input 
                    type="text"
                    value={formData.iconUrl.startsWith('data:') ? 'File Uploaded' : formData.iconUrl}
                    onChange={e => setFormData({ ...formData, iconUrl: e.target.value })}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs"
                    disabled={formData.iconUrl.startsWith('data:')}
                  />
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl"
                  >
                    <Upload size={16} />
                  </button>
                </div>
                <div className="flex justify-end gap-2">
                  <button onClick={() => setEditingId(null)} className="px-4 py-2 text-slate-400 font-bold hover:bg-slate-100 rounded-xl">Cancel</button>
                  <button onClick={() => handleUpdate(setting.id)} className="px-4 py-2 bg-green-500 text-white font-bold rounded-xl hover:bg-green-600">Save</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 overflow-hidden p-2">
                    <img src={setting.iconUrl} alt="Vehicle Icon" className="max-w-full max-h-full object-contain" referrerPolicy="no-referrer" />
                  </div>
                  <div>
                    <p className="font-black text-slate-800 tracking-tight text-lg">{setting.vehicleNumber}</p>
                    <p className="text-[10px] text-slate-400 font-bold truncate max-w-[120px]">
                      {setting.iconUrl.startsWith('data:') ? 'Custom Upload' : setting.iconUrl}
                    </p>
                  </div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => startEditing(setting)} className="p-3 text-slate-400 hover:bg-slate-100 rounded-xl transition-all"><Edit2 size={18} /></button>
                  <button onClick={() => removeIconSetting(setting.id)} className="p-3 text-red-400 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={18} /></button>
                </div>
              </div>
            )}
          </div>
        ))}
        {iconSettings.length === 0 && !isAdding && (
          <div className="col-span-full py-24 text-center space-y-4 bg-white rounded-[3rem] border border-dashed border-slate-200">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
              <Truck size={40} />
            </div>
            <div className="space-y-1">
              <p className="text-lg font-black text-slate-800 uppercase tracking-tight">No specific icons configured</p>
              <p className="text-sm text-slate-400 max-w-md mx-auto">Add vehicle-specific icons here, or use the global icon setting above for all vehicles.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
