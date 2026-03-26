import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Truck, Shield, Clock, Globe, BarChart3, Package } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils';

const CAROUSEL_IMAGES = [
  {
    url: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=2070&auto=format&fit=crop",
    title: "Real-time Delivery Tracking",
    description: "Monitor your shipments with precision and ease."
  },
  {
    url: "https://images.unsplash.com/photo-1566576721346-d4a3b4eaad5b?q=80&w=2070&auto=format&fit=crop",
    title: "AI-Powered Logistics",
    description: "Smart detection and automated warehouse management."
  },
  {
    url: "https://images.unsplash.com/photo-1578575437130-527eed3abbec?q=80&w=2070&auto=format&fit=crop",
    title: "Global Supply Chain",
    description: "Seamless integration across air, sea, and land."
  },
  {
    url: "https://images.unsplash.com/photo-1519003722824-194d4455a60c?q=80&w=2070&auto=format&fit=crop",
    title: "Dedicated Fleet Management",
    description: "Optimizing routes and vehicle utilization for maximum efficiency."
  },
  {
    url: "https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop",
    title: "Strategic Operations",
    description: "Expert management and planning for complex logistics needs."
  },
  {
    url: "https://images.unsplash.com/photo-1521737711867-e3b97375f902?q=80&w=2070&auto=format&fit=crop",
    title: "Collaborative Teamwork",
    description: "Our dedicated professionals ensuring your success."
  },
  {
    url: "https://images.unsplash.com/photo-1506784983877-45594efa4cbe?q=80&w=2070&auto=format&fit=crop",
    title: "Efficient Loading Zones",
    description: "Streamlined processes for faster turnaround times."
  }
];

export default function HomePage() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % CAROUSEL_IMAGES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="overflow-x-hidden">
      {/* Hero Section */}
      <section className="relative h-[90vh] flex items-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0, scale: 1.1 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.5 }}
              className="absolute inset-0"
            >
              <img 
                src={CAROUSEL_IMAGES[currentIndex].url} 
                alt="Logistics Background" 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </motion.div>
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-slate-900/40" />
        </div>

        <div className="container mx-auto px-6 relative z-10">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-12">
            <motion.div 
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="max-w-3xl"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/20 border border-primary/30 text-primary-foreground text-xs font-bold uppercase tracking-wider mb-6">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                PAN India Logistics Network
              </div>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentIndex}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.5 }}
                >
                  <h1 className="text-5xl md:text-7xl font-extrabold text-white mb-6 leading-tight">
                    {CAROUSEL_IMAGES[currentIndex].title.split(' ').map((word, i) => (
                      <span key={i} className={i === 1 ? "text-primary" : ""}>{word} </span>
                    ))}
                  </h1>
                  <p className="text-xl text-slate-300 mb-10 leading-relaxed max-w-2xl">
                    {CAROUSEL_IMAGES[currentIndex].description}
                  </p>
                </motion.div>
              </AnimatePresence>
              
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/track" className="bg-primary hover:bg-secondary text-white px-8 py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 transition-all shadow-xl shadow-primary/20">
                  Track Consignment <ArrowRight size={20} />
                </Link>
                <Link to="/services" className="bg-white/10 hover:bg-white/20 backdrop-blur-md text-white border border-white/20 px-8 py-4 rounded-xl font-bold text-lg flex items-center justify-center transition-all">
                  Get Quote
                </Link>
              </div>

              {/* Carousel Indicators */}
              <div className="flex gap-2 mt-12">
                {CAROUSEL_IMAGES.map((_, idx) => (
                  <button 
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    className={cn(
                      "h-1.5 rounded-full transition-all duration-500",
                      idx === currentIndex ? "w-12 bg-primary" : "w-3 bg-white/30 hover:bg-white/50"
                    )}
                  />
                ))}
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="relative">
              <img 
                src="https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&q=80&w=1000" 
                alt="Warehouse" 
                className="rounded-3xl shadow-2xl relative z-10"
                referrerPolicy="no-referrer"
              />
              <div className="absolute -bottom-6 -right-6 w-64 h-64 bg-primary/10 rounded-3xl -z-0" />
              <div className="absolute top-12 -left-12 bg-white p-6 rounded-2xl shadow-xl z-20 hidden md:block">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-green-100 flex items-center justify-center text-green-600">
                    <Shield size={24} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">HACCP Certified</p>
                    <p className="text-xs text-slate-500">Food Grade Standards</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="space-y-8">
              <div className="space-y-4">
                <h2 className="text-sm font-black text-primary uppercase tracking-widest">About Sikka Industries & Logistics</h2>
                <h3 className="text-4xl font-bold text-slate-900 leading-tight">Your Trusted Partner in Global Logistics Solutions</h3>
                <p className="text-lg text-slate-600 leading-relaxed">
                  Sikka Industries & Logistics is a leading logistics provider with a strong PAN India network, offering freight forwarding, manufacturing, repacking, and warehousing solutions. We specialize in providing end-to-end supply chain management that drives efficiency and growth for our clients.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  { icon: Globe, title: 'Global Reach', desc: 'International sea and air freight services.' },
                  { icon: Clock, title: 'On-Time Delivery', desc: 'Precision tracking and timely arrivals.' },
                  { icon: BarChart3, title: 'AI Monitoring', desc: 'Advanced CCTV and counting systems.' },
                  { icon: Shield, title: 'Secure Handling', desc: 'Full insurance and safety protocols.' },
                ].map((item, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="shrink-0 w-10 h-10 rounded-lg bg-white shadow-sm flex items-center justify-center text-primary">
                      <item.icon size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{item.title}</h4>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
              <Link to="/services" className="inline-flex items-center gap-2 text-primary font-bold hover:gap-3 transition-all">
                Explore All Services <ArrowRight size={18} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Services Highlights */}
      <section className="py-24 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-sm font-black text-primary uppercase tracking-widest">Our Core Services</h2>
            <h3 className="text-4xl font-bold text-slate-900">Comprehensive Solutions for Every Logistics Need</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              { title: 'Warehousing', icon: Package, desc: 'Public & Contract warehousing with HACCP certified food grade standards.' },
              { title: 'Rail Freight', icon: Truck, desc: 'Extensive rail network covering all of India for cost-effective transport.' },
              { title: 'Air & Sea Freight', icon: Globe, desc: 'Domestic and international shipping solutions for global commerce.' },
              { title: 'Transport', icon: Truck, desc: 'Door-to-door domestic transport via truck and rail networks.' },
              { title: 'Manufacturing', icon: Package, desc: 'Specialized manufacturing and packaging services for various industries.' },
              { title: 'Compliance', icon: Shield, desc: 'Regulatory compliance and insurance arrangement services.' },
            ].map((service, i) => (
              <motion.div 
                key={i}
                whileHover={{ y: -5 }}
                className="group p-8 rounded-3xl bg-slate-50 border border-slate-100 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 transition-all"
              >
                <div className="w-14 h-14 rounded-2xl bg-white shadow-sm flex items-center justify-center text-primary mb-6 group-hover:bg-primary group-hover:text-white transition-colors">
                  <service.icon size={28} />
                </div>
                <h4 className="text-xl font-bold text-slate-900 mb-3">{service.title}</h4>
                <p className="text-slate-500 text-sm leading-relaxed mb-6">{service.desc}</p>
                <Link to="/services" className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5 hover:gap-2 transition-all">
                  Learn More <ArrowRight size={14} />
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary relative overflow-hidden">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-white/5 skew-x-12 translate-x-1/4" />
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <h2 className="text-4xl md:text-5xl font-bold text-white">Ready to streamline your supply chain?</h2>
            <p className="text-xl text-blue-100">Join thousands of businesses that trust Sikka Industries & Logistics for their logistics needs.</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/track" className="bg-white text-primary hover:bg-blue-50 px-10 py-4 rounded-xl font-bold text-lg transition-all shadow-lg">
                Track Your Shipment
              </Link>
              <Link to="/login" className="bg-primary-foreground/10 hover:bg-primary-foreground/20 text-white border border-white/20 px-10 py-4 rounded-xl font-bold text-lg transition-all">
                Client Portal
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
