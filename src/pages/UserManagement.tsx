import React, { useState } from 'react';
import { useUsers, User } from '@/context/UserContext';
import { useMasterData } from '@/context/MasterDataContext';
import { getActivePlants } from '@/services/getActivePlants';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Users,
  Shield,
  Mail,
  Phone,
  CheckCircle2,
  XCircle,
  X,
  AlertCircle,
  Lock,
  Eye,
  EyeOff,
  Layout,
  Factory
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/utils';

const PAGE_OPTIONS = [
  'Dashboard',
  'Trip Board', 
  'Gate Entry', 
  'Admin', 
  'Report Analysis', 
  'Tracking', 
  'Freight', 
  'User Management'
];

export default function UserManagement() {
  const { users, addUser, updateUser, deleteUser } = useUsers();
  const { data: masterData } = useMasterData();
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState<Partial<User>>({
    name: '',
    email: '',
    phone: '',
    username: '',
    password: '',
    role: 'Operator',
    status: 'Active',
    pageAccess: [],
    plantAccess: []
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validatePassword = (pass: string) => {
    if (pass.length < 8 || pass.length > 15) return 'Password must be 8-15 characters long.';
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(pass)) return 'Must include at least 1 special character.';
    if ((pass.match(/\d/g) || []).length < 3) return 'Must include at least 3 digits.';
    if (!/[A-Z]/.test(pass)) return 'Must include at least 1 uppercase letter.';
    return '';
  };

  const validateMobile = (mobile: string) => {
    const digits = mobile.replace(/\D/g, '');
    if (digits.length !== 10) return 'Must be a 10-digit Indian mobile number.';
    return '';
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    
    // Clear error when typing
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const togglePageAccess = (page: string) => {
    setFormData(prev => {
      const current = prev.pageAccess || [];
      const updated = current.includes(page)
        ? current.filter(p => p !== page)
        : [...current, page];
      return { ...prev, pageAccess: updated };
    });
  };

  const togglePlantAccess = (plant: string) => {
    setFormData(prev => {
      const current = prev.plantAccess || [];
      const updated = current.includes(plant)
        ? current.filter(p => p !== plant)
        : [...current, plant];
      return { ...prev, plantAccess: updated };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    const mobileError = validateMobile(formData.phone || '');
    if (mobileError) newErrors.phone = mobileError;

    if (!editingUser) {
      const passwordError = validatePassword(formData.password || '');
      if (passwordError) newErrors.password = passwordError;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const formattedPhone = `+91${formData.phone?.replace(/\D/g, '')}`;
    const submissionData = { ...formData, phone: formattedPhone } as Omit<User, 'id'>;

    if (editingUser) {
      updateUser({ ...editingUser, ...submissionData } as User);
    } else {
      addUser(submissionData);
    }

    closeModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      username: '',
      password: '',
      role: 'Operator',
      status: 'Active',
      pageAccess: [],
      plantAccess: []
    });
    setErrors({});
  };

  const handleEdit = (user: User) => {
    setEditingUser(user);
    setFormData({
      ...user,
      phone: user.phone.replace('+91', '')
    });
    setIsModalOpen(true);
  };

  const filteredUsers = users.filter(user => 
    user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    user.role.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-3xl font-bold text-slate-800">User Management</h2>
          <p className="text-slate-500">Manage system users, roles, and access permissions.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="bg-primary hover:bg-secondary text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2 transition-all shadow-lg shadow-primary/20"
        >
          <Plus size={20} /> Add New User
        </button>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex flex-wrap items-center justify-between gap-6">
          <div className="relative flex-1 min-w-[300px]">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
            <input 
              type="text" 
              placeholder="Search by name, email, or role..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-primary/20"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">User</th>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Contact</th>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Role</th>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Plant Access</th>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Status</th>
                <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map((user) => (
                <tr key={user.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                        {user.name.split(' ').map(n => n[0]).join('')}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-800">{user.name}</p>
                        <p className="text-xs text-slate-500">@{user.username}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="space-y-1">
                      <p className="text-xs text-slate-600 flex items-center gap-2"><Mail size={12} /> {user.email}</p>
                      <p className="text-xs text-slate-600 flex items-center gap-2"><Phone size={12} /> {user.phone}</p>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-2">
                      <Shield size={14} className="text-primary" />
                      <span className="text-sm font-medium text-slate-700">{user.role}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-wrap gap-1 justify-center">
                      {user.plantAccess && user.plantAccess.length > 0 ? (
                        user.plantAccess.map((p, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600 border border-slate-200">
                            {p}
                          </span>
                        ))
                      ) : (
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest italic">All Plants</span>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                      user.status === 'Active' ? "bg-green-50 text-green-600" : "bg-red-50 text-red-600"
                    )}>
                      {user.status === 'Active' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                      {user.status}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleEdit(user)}
                        className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => deleteUser(user.id)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Showing {filteredUsers.length} of {users.length} users</p>
        </div>
      </div>

      {/* Add/Edit User Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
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
              className="relative w-full max-w-3xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary flex items-center justify-center text-white shadow-lg shadow-primary/20">
                    <Users size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-800">{editingUser ? 'Edit User' : 'Add New User'}</h3>
                    <p className="text-sm text-slate-500">Configure user profile and access permissions.</p>
                  </div>
                </div>
                <button onClick={closeModal} className="p-2 hover:bg-slate-100 rounded-xl text-slate-400">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col h-full overflow-hidden">
                <div className="flex-1 overflow-y-auto p-8 blue-scrollbar space-y-8">
                  {/* Basic Info */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Users size={14} /> Basic Information
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Full Name</label>
                        <input 
                          required 
                          name="name"
                          value={formData.name}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" 
                          placeholder="Enter full name" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Email Address</label>
                        <input 
                          required 
                          type="email"
                          name="email"
                          value={formData.email}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" 
                          placeholder="email@example.com" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Mobile Number</label>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">+91</span>
                          <input 
                            required 
                            name="phone"
                            value={formData.phone}
                            onChange={handleInputChange}
                            className={cn(
                              "w-full pl-12 pr-4 py-3 rounded-xl border outline-none transition-all",
                              errors.phone ? "border-red-300 focus:ring-red-100" : "border-slate-200 focus:ring-primary/20"
                            )} 
                            placeholder="10-digit number" 
                          />
                        </div>
                        {errors.phone && <p className="text-[10px] font-bold text-red-500 mt-1">{errors.phone}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Role</label>
                        <select 
                          name="role"
                          value={formData.role}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none bg-white"
                        >
                          <option value="Admin">Admin</option>
                          <option value="Manager">Manager</option>
                          <option value="Operator">Operator</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Credentials */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Lock size={14} /> Credentials
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Username</label>
                        <input 
                          required 
                          name="username"
                          value={formData.username}
                          onChange={handleInputChange}
                          className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-primary/20 outline-none" 
                          placeholder="Choose a username" 
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Password</label>
                        <div className="relative">
                          <input 
                            required={!editingUser}
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            value={formData.password}
                            onChange={handleInputChange}
                            className={cn(
                              "w-full px-4 py-3 rounded-xl border outline-none transition-all pr-12",
                              errors.password ? "border-red-300 focus:ring-red-100" : "border-slate-200 focus:ring-primary/20"
                            )} 
                            placeholder={editingUser ? "Leave blank to keep current" : "Enter password"} 
                          />
                          <button 
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                          </button>
                        </div>
                        {errors.password && <p className="text-[10px] font-bold text-red-500 mt-1">{errors.password}</p>}
                        {!editingUser && (
                          <p className="text-[9px] text-slate-400 mt-1">
                            8-15 chars, 1 special, 3 digits, 1 uppercase.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Page Access */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Layout size={14} /> Page Access Control
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {PAGE_OPTIONS.map(page => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => togglePageAccess(page)}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                            formData.pageAccess?.includes(page)
                              ? "bg-primary border-primary text-white shadow-md shadow-primary/20"
                              : "bg-white border-slate-200 text-slate-500 hover:border-primary/50"
                          )}
                        >
                          {page}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Plant Access */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Factory size={14} /> Plant Access Control
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {getActivePlants(masterData.plant).map(plant => (
                        <button
                          key={plant.id}
                          type="button"
                          onClick={() => togglePlantAccess(plant.plant_name)}
                          className={cn(
                            "px-4 py-2 rounded-xl text-xs font-bold border transition-all",
                            formData.plantAccess?.includes(plant.plant_name)
                              ? "bg-primary border-primary text-white shadow-md shadow-primary/20"
                              : "bg-white border-slate-200 text-slate-500 hover:border-primary/50"
                          )}
                        >
                          {plant.plant_name}
                        </button>
                      ))}
                    </div>
                  </div>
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
                    {editingUser ? 'UPDATE USER' : 'CREATE USER'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
