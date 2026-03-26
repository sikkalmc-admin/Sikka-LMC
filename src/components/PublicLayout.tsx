import React from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Menu, X } from 'lucide-react';
import { cn } from '@/utils';

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const [isMenuOpen, setIsMenuOpen] = React.useState(false);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-slate-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-3">
            <img 
              src="https://sikkaenterprises.com/assets/images/Capture13.51191245_std.JPG" 
              alt="Sikka Logo" 
              className="h-10 w-10 rounded"
            />
            <span className="font-bold text-lg md:text-xl tracking-tight text-slate-900 whitespace-nowrap">
              SIKKA INDUSTRIES <span className="text-primary">& LOGISTICS</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-8">
            <Link to="/" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Home</Link>
            <Link to="/services" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Services</Link>
            <Link to="/track" className="text-sm font-medium text-slate-600 hover:text-primary transition-colors">Track</Link>
            <Link to="/login" className="bg-primary hover:bg-secondary text-white px-5 py-2 rounded-full text-sm font-semibold transition-all shadow-md hover:shadow-lg">Login</Link>
          </nav>

          <button className="md:hidden p-2" onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-100 p-6 space-y-4 animate-in fade-in slide-in-from-top-4">
            <Link to="/" className="block text-base font-medium text-slate-600" onClick={() => setIsMenuOpen(false)}>Home</Link>
            <Link to="/services" className="block text-base font-medium text-slate-600" onClick={() => setIsMenuOpen(false)}>Services</Link>
            <Link to="/track" className="block text-base font-medium text-slate-600" onClick={() => setIsMenuOpen(false)}>Track</Link>
            <Link to="/login" className="block bg-primary text-white px-5 py-3 rounded-xl text-center font-semibold" onClick={() => setIsMenuOpen(false)}>Login</Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        {children}
      </main>

      {/* Footer */}
      {!window.location.pathname.includes('/login') && (
        <footer className="bg-slate-900 text-slate-300 pt-16 pb-8">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <img src="https://sikkaenterprises.com/assets/images/Capture13.51191245_std.JPG" alt="Logo" className="h-10 w-10 rounded bg-white p-0.5" />
              <span className="font-bold text-white text-lg">SIKKA INDUSTRIES <span className="text-primary">& LOGISTICS</span></span>
            </div>
            <p className="text-sm leading-relaxed">
              World-class provider of innovative logistics and supply chain services. Leading the industry with PAN India network and AI-driven solutions.
            </p>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">Quick Links</h4>
            <ul className="space-y-4 text-sm">
              <li><Link to="/" className="hover:text-primary transition-colors">Home</Link></li>
              <li><Link to="/services" className="hover:text-primary transition-colors">Our Services</Link></li>
              <li><Link to="/track" className="hover:text-primary transition-colors">Track Consignment</Link></li>
              <li><Link to="/login" className="hover:text-primary transition-colors">Client Portal</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">Contact Us</h4>
            <ul className="space-y-4 text-sm">
              <li className="flex gap-3"><MapPin size={18} className="text-primary shrink-0" /> <span>Delhi: +91 11 27205565<br/>Ghaziabad: +91 120 4290010</span></li>
              <li className="flex gap-3"><Mail size={18} className="text-primary shrink-0" /> <span className="break-all">queries@sikkaenterprises.com<br/>sikkapanindia@gmail.com</span></li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-bold mb-6">Newsletter</h4>
            <p className="text-sm mb-4">Subscribe to get latest updates and logistics news.</p>
            <div className="flex gap-2">
              <input type="email" placeholder="Email address" className="bg-slate-800 border-none rounded-lg px-4 py-2 text-sm w-full focus:ring-1 focus:ring-primary outline-none" />
              <button className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-bold">Join</button>
            </div>
          </div>
        </div>
        
        <div className="max-w-7xl mx-auto px-6 pt-8 border-t border-slate-800 flex flex-col md:flex-row justify-between items-center gap-4 text-xs">
          <p>© 2026 Sikka Industries & Logistics. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white">Privacy Policy</a>
            <a href="#" className="hover:text-white">Terms of Service</a>
            <a href="#" className="hover:text-white">Cookie Policy</a>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
