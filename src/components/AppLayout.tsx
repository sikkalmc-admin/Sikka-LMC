import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useMasterData } from '@/context/MasterDataContext';
import { getActivePlants } from '@/services/getActivePlants';
import { 
  LayoutDashboard, 
  DoorOpen, 
  PlusCircle, 
  Truck, 
  MapPin, 
  IndianRupee, 
  Settings,
  Users,
  LogOut,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Map as MapIcon,
  Settings2,
  BarChart3
} from 'lucide-react';
import { cn } from '@/utils';

const sidebarItems = [
  { name: 'Dashboard', icon: LayoutDashboard, path: '/app' },
  { name: 'Gate Entry', icon: DoorOpen, path: '/app/gate-entry' },
  { name: 'Create Order', icon: PlusCircle, path: '/app/create-order' },
  { name: 'Trip Board', icon: Truck, path: '/app/trip-board' },
  { name: 'Track', icon: MapPin, path: '/app/track' },
  { name: 'Freight', icon: IndianRupee, path: '/app/freight' },
  { name: 'Report Analysis', icon: BarChart3, path: '/app/reports' },
  { name: 'GPS Live Map', icon: MapIcon, path: '/app/gps-map', section: 'Admin' },
  { name: 'GPS Setting', icon: Settings2, path: '/app/gps-settings', section: 'Admin' },
  { name: 'User Management', icon: Users, path: '/app/users', section: 'Admin' },
  { name: 'Admin Panel', icon: Settings, path: '/app/admin', section: 'Admin' },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { logout, user } = useAuth();
  const { data: masterData } = useMasterData();
  const location = useLocation();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);
  const [isCollapsed, setIsCollapsed] = React.useState(false);

  const currentPlant = React.useMemo(() => {
    if (!user || user.role === 'Admin' || !user.plantAccess || user.plantAccess.length === 0) return 'All Plants';
    
    // Check if the first plant in access actually exists in master data and is active
    const firstPlant = user.plantAccess[0];
    const allActivePlants = getActivePlants(masterData.plant);
    const plantExists = allActivePlants.some(p => 
      p.plant_name.toLowerCase() === firstPlant.toLowerCase()
    );
    
    if (!plantExists) {
      // Find the first available active plant that the user has access to
      const availablePlant = allActivePlants.find(p => 
        user.plantAccess.some(ap => ap.toLowerCase() === p.plant_name.toLowerCase())
      );
      return availablePlant ? availablePlant.plant_name : 'No Access';
    }
    
    return firstPlant;
  }, [user?.plantAccess, masterData.plant]);

  const filteredSidebarItems = sidebarItems.filter(item => {
    if (!user) return false;
    // If user has no pageAccess defined (legacy or admin), show all for now or a default set
    if (!user.pageAccess || user.pageAccess.length === 0) return true;
    
    // Map sidebar item names to pageAccess options
    const pageMap: Record<string, string> = {
      'Dashboard': 'Dashboard',
      'Gate Entry': 'Gate Entry',
      'Create Order': 'Trip Board',
      'Trip Board': 'Trip Board',
      'Track': 'Tracking',
      'Freight': 'Freight',
      'Report Analysis': 'Report Analysis',
      'GPS Live Map': 'Tracking',
      'GPS Setting': 'Admin',
      'User Management': 'User Management',
      'Admin Panel': 'Admin'
    };

    const requiredPage = pageMap[item.name];
    return !requiredPage || user.pageAccess.includes(requiredPage) || user.role === 'Admin';
  });

  // Check if current path is allowed
  React.useEffect(() => {
    const currentItem = sidebarItems.find(i => i.path === location.pathname);
    if (currentItem && user && user.pageAccess && user.pageAccess.length > 0 && user.role !== 'Admin') {
      const pageMap: Record<string, string> = {
        'Dashboard': 'Dashboard',
        'Gate Entry': 'Gate Entry',
        'Create Order': 'Trip Board',
        'Trip Board': 'Trip Board',
        'Track': 'Tracking',
        'Freight': 'Freight',
        'Report Analysis': 'Report Analysis',
        'GPS Live Map': 'Tracking',
        'GPS Setting': 'Admin',
        'User Management': 'User Management',
        'Admin Panel': 'Admin'
      };
      const requiredPage = pageMap[currentItem.name];
      if (requiredPage && !user.pageAccess.includes(requiredPage)) {
        // Redirect to first allowed page or dashboard
        // For now, just a warning or redirect to /app
      }
    }
  }, [location.pathname, user]);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 bg-slate-900 text-white transition-all duration-300 transform lg:translate-x-0 lg:static lg:inset-0 flex flex-col shadow-2xl shadow-slate-900/20",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full",
        isCollapsed ? "w-20" : "w-64"
      )}>
        <div className="h-full flex flex-col relative">
          <div className={cn(
            "p-6 flex items-center gap-3 border-b border-slate-800 transition-all overflow-hidden whitespace-nowrap",
            isCollapsed && "px-4 justify-center"
          )}>
            <img 
              src="https://sikkaenterprises.com/assets/images/Capture13.51191245_std.JPG" 
              alt="Sikka Logo" 
              className="h-8 w-8 rounded bg-white p-0.5 flex-shrink-0"
            />
            {!isCollapsed && (
              <span className="font-bold text-[11px] tracking-tight animate-in fade-in slide-in-from-left-2 uppercase whitespace-nowrap">
                SIKKA INDUSTRIES & LOGISTICS
              </span>
            )}
          </div>

          <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
            {filteredSidebarItems.map((item, index) => {
              const isActive = location.pathname === item.path;
              const isFirstInSection = index === 0 || (filteredSidebarItems[index - 1] as any).section !== (item as any).section;
              
              return (
                <React.Fragment key={item.path}>
                  {(item as any).section && isFirstInSection && !isCollapsed && (
                    <div className="px-4 pt-4 pb-2">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{(item as any).section}</span>
                    </div>
                  )}
                  <Link
                    to={item.path}
                    onClick={() => setIsSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-lg transition-all group relative",
                      isActive 
                        ? "bg-primary text-white shadow-lg shadow-primary/20" 
                        : "text-slate-400 hover:bg-slate-800 hover:text-white",
                      isCollapsed && "justify-center px-0"
                    )}
                  >
                    <item.icon size={20} className="flex-shrink-0" />
                    {!isCollapsed && <span className="font-medium animate-in fade-in slide-in-from-left-2">{item.name}</span>}
                    
                    {/* Tooltip for collapsed state */}
                    {isCollapsed && (
                      <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap uppercase tracking-widest shadow-xl">
                        {item.name}
                      </div>
                    )}
                  </Link>
                </React.Fragment>
              );
            })}
          </nav>

          <div className={cn(
            "p-4 border-t border-slate-800 transition-all",
            isCollapsed && "px-2"
          )}>
            <div className={cn(
              "flex items-center gap-3 px-4 py-3 mb-2 transition-all overflow-hidden",
              isCollapsed && "px-0 justify-center"
            )}>
              <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center font-bold text-xs flex-shrink-0">
                {user?.username?.substring(0, 2).toUpperCase() || '??'}
              </div>
              {!isCollapsed && (
                <div className="flex-1 overflow-hidden animate-in fade-in slide-in-from-left-2">
                  <p className="text-sm font-medium truncate">{user?.username || 'Guest'}</p>
                  <p className="text-xs text-slate-500 truncate">Administrator</p>
                </div>
              )}
            </div>
            <button 
              onClick={logout}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-all group relative",
                isCollapsed && "justify-center px-0"
              )}
            >
              <LogOut size={20} className="flex-shrink-0" />
              {!isCollapsed && <span className="font-medium animate-in fade-in slide-in-from-left-2">Logout</span>}
              
              {isCollapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 bg-red-500 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap uppercase tracking-widest shadow-xl">
                  Logout
                </div>
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 sticky top-0 z-40 shadow-sm">
          <div className="flex items-center gap-4">
            <button 
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors group relative"
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setIsSidebarOpen(true);
                } else {
                  setIsCollapsed(!isCollapsed);
                }
              }}
              title={isCollapsed ? "Show Menu" : "Hide Menu"}
            >
              <Menu size={24} />
              {/* Tooltip */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 px-2 py-1 bg-slate-800 text-white text-[10px] font-bold rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap uppercase tracking-widest shadow-xl">
                {isCollapsed ? "Show Menu" : "Hide Menu"}
              </div>
            </button>
            
            <h1 className="text-lg font-bold text-slate-800 tracking-tight">
              {sidebarItems.find(i => i.path === location.pathname)?.name || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-6">
            <div className="hidden sm:block text-right border-r border-slate-100 pr-6">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Current Plant</p>
              <p className="text-sm font-bold text-slate-800">
                {currentPlant}
              </p>
            </div>
            <div className="flex items-center gap-3">
               <div className="h-8 w-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-600 font-bold text-xs">
                {user?.username?.substring(0, 2).toUpperCase() || '??'}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 overflow-x-hidden">
          {children}
        </main>
      </div>

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  );
}
