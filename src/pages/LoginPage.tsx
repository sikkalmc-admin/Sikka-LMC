import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { Link } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, AlertCircle, Home } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '@/utils';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    // Small delay to show loading state
    setTimeout(() => {
      try {
        const success = login(username, password);
        if (success) {
          navigate('/app');
        } else {
          setError('Invalid username or password. Please try again.');
        }
      } catch (err) {
        console.error('Login error:', err);
        setError('An unexpected error occurred. Please try clicking "Reset System Data" below if the problem persists.');
      } finally {
        setIsLoading(false);
      }
    }, 800);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#f3f4f6] font-sans selection:bg-[#caa64a]/30">
      {/* Main Container with Animated Golden Border */}
      <div className="relative group p-[2px] rounded-[2.5rem] overflow-hidden shadow-2xl max-w-3xl w-full mx-4">
        {/* Animated Border Background */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#caa64a] via-[#f3e2b3] to-[#caa64a] animate-gradient-x opacity-70"></div>
        <div className="absolute inset-0 bg-[conic-gradient(from_0deg,#caa64a_0%,#f3e2b3_25%,#caa64a_50%,#f3e2b3_75%,#caa64a_100%)] animate-slow-spin opacity-40"></div>
        
        {/* Inner Panel */}
        <div className="relative bg-white rounded-[2.4rem] overflow-hidden flex flex-col md:flex-row min-h-[480px]">
          
          {/* Left Section: Visual Branding */}
          <div className="md:w-5/12 relative overflow-hidden bg-slate-900">
            <img 
              src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&q=80&w=1200" 
              alt="Logistics Fleet" 
              className="w-full h-full object-cover opacity-80 scale-105 group-hover:scale-100 transition-transform duration-1000"
              referrerPolicy="no-referrer"
            />
            {/* Subtle Gradient Overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-slate-900/20"></div>
          </div>

          {/* Right Section: Login Form */}
          <div className="md:w-7/12 p-8 md:p-10 flex flex-col justify-center">
            <div className="mb-6">
              <h1 className="text-2xl font-black text-[#caa64a] tracking-tight mb-1">
                Sikka Industries & Logistics
              </h1>
              <p className="text-slate-400 text-[10px] font-medium uppercase tracking-[0.2em]">
                Enterprise Portal Access
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-red-50 border border-red-100 text-red-600 p-3 rounded-xl flex items-center gap-3 text-xs font-bold"
                >
                  <AlertCircle size={16} />
                  {error}
                </motion.div>
              )}

              <div className="space-y-4">
                {/* User Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    User <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group/input">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within/input:text-[#caa64a] transition-colors" size={18} />
                    <input 
                      type="text" 
                      required
                      placeholder="Username or ID"
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#caa64a]/20 focus:border-[#caa64a] outline-none transition-all text-sm text-slate-700 font-medium placeholder:text-slate-300"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-1">
                    Password <span className="text-red-500">*</span>
                  </label>
                  <div className="relative group/input">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within/input:text-[#caa64a] transition-colors" size={18} />
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      required
                      placeholder="••••••••"
                      className="w-full pl-11 pr-11 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-[#caa64a]/20 focus:border-[#caa64a] outline-none transition-all text-sm text-slate-700 font-medium placeholder:text-slate-300"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-600 transition-colors"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer group">
                  <div className="relative flex items-center">
                    <input type="checkbox" className="peer sr-only" />
                    <div className="w-4 h-4 border-2 border-slate-200 rounded peer-checked:bg-[#caa64a] peer-checked:border-[#caa64a] transition-all"></div>
                    <div className="absolute inset-0 flex items-center justify-center text-white opacity-0 peer-checked:opacity-100 transition-opacity">
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-slate-500 group-hover:text-slate-700 transition-colors">Remember me</span>
                </label>
                <a href="#" className="text-xs font-bold text-[#caa64a] hover:text-[#b08d3a] transition-colors">Forgot Password?</a>
              </div>

              <button 
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#caa64a] hover:bg-[#b08d3a] text-white py-4 rounded-xl font-black text-base tracking-widest uppercase transition-all shadow-xl shadow-[#caa64a]/20 disabled:opacity-50 flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                {isLoading ? (
                  <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>LOG ON</>
                )}
              </button>

              <div className="pt-4 border-t border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center mb-2">Demo Credentials</p>
                <div className="flex justify-center gap-4">
                  <div className="text-center">
                    <p className="text-[9px] font-black text-slate-500">Admin</p>
                    <p className="text-[9px] text-slate-400">ajaysomra / Mayank@2012</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[9px] font-black text-slate-500">Manager</p>
                    <p className="text-[9px] text-slate-400">mayank / Sikka@123</p>
                  </div>
                </div>
                <div className="mt-4 flex justify-center">
                  <button 
                    type="button"
                    onClick={() => {
                      if (window.confirm('This will reset all users, orders, and gate entries to default demo data. Continue?')) {
                        localStorage.clear();
                        window.location.reload();
                      }
                    }}
                    className="text-[8px] font-bold text-red-400 hover:text-red-600 uppercase tracking-widest transition-colors"
                  >
                    Trouble Logging In? Reset System Data
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Footer Area */}
      <div className="mt-12 w-full max-w-5xl px-4 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex-1">
          <Link 
            to="/" 
            className="inline-flex items-center gap-2 text-slate-400 hover:text-[#caa64a] transition-colors group"
            title="Back to Website"
          >
            <div className="w-8 h-8 rounded-full bg-white shadow-md border border-slate-100 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Home size={16} />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-widest hidden md:block">Back to Website</span>
          </Link>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] text-center">
          copyright © Sikka Industries & Logistics All rights Reserved
        </p>
        <div className="flex-1"></div>
      </div>

      {/* Custom Animations */}
      <style>{`
        @keyframes slow-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes gradient-x {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .animate-slow-spin {
          animation: slow-spin 15s linear infinite;
        }
        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 8s ease infinite;
        }
      `}</style>
    </div>
  );
}
