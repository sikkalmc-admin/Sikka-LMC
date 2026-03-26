import React from 'react';
import { motion } from 'motion/react';
import { 
  Factory, 
  Warehouse, 
  Train, 
  Truck, 
  Ship, 
  Plane, 
  ClipboardCheck,
  ShieldCheck,
  Cctv,
  Binary,
  ArrowRight
} from 'lucide-react';

const mainServices = [
  { 
    title: 'Manufacturing & Packaging', 
    icon: Factory, 
    desc: 'HACCP Certified Food Grade manufacturing and packaging solutions tailored to industry standards.',
    features: ['Food Grade Standards', 'Custom Packaging', 'Quality Control']
  },
  { 
    title: 'Public & Contract Warehousing', 
    icon: Warehouse, 
    desc: 'Flexible storage solutions with state-of-the-art inventory management and security.',
    features: ['Climate Control', 'Inventory Tracking', 'Flexible Terms']
  },
  { 
    title: 'Rail Freight (All India)', 
    icon: Train, 
    desc: 'Extensive rail logistics covering every corner of India for bulk and heavy cargo.',
    features: ['Cost Effective', 'PAN India Reach', 'Bulk Handling']
  },
  { 
    title: 'Domestic Transport', 
    icon: Truck, 
    desc: 'Reliable door-to-door transport services using our vast fleet of trucks and rail connections.',
    features: ['Last Mile Delivery', 'GPS Tracking', 'Express Options']
  },
  { 
    title: 'Sea Freight', 
    icon: Ship, 
    desc: 'Domestic and international sea shipping services connecting major ports worldwide.',
    features: ['FCL & LCL', 'Port Handling', 'Global Network']
  },
  { 
    title: 'Air Freight', 
    icon: Plane, 
    desc: 'Fast and secure domestic and international air cargo services for time-sensitive shipments.',
    features: ['Express Delivery', 'Secure Handling', 'Global Logistics']
  },
  { 
    title: 'Regulatory Compliance', 
    icon: ClipboardCheck, 
    desc: 'Expert assistance with documentation, customs clearance, and regulatory requirements.',
    features: ['Customs Support', 'Documentation', 'Legal Advisory']
  }
];

const godownServices = [
  { title: 'Loading / Unloading', icon: Truck },
  { title: 'AI CCTV Monitoring', icon: Cctv },
  { title: 'AI-based Counting', icon: Binary },
  { title: 'Restacking / Repacking', icon: Warehouse },
  { title: 'Forklift & Crane Support', icon: Factory },
  { title: 'Insurance Arrangement', icon: ShieldCheck },
];

export default function ServicesPage() {
  return (
    <div className="bg-white">
      {/* Header */}
      <section className="bg-slate-900 py-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20">
          <img 
            src="https://images.unsplash.com/photo-1494412574743-01947f04824d?auto=format&fit=crop&q=80&w=2000" 
            alt="Services" 
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="container mx-auto px-6 relative z-10 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">Our Services</h1>
          <p className="text-xl text-slate-300 max-w-2xl mx-auto">
            Comprehensive logistics and supply chain solutions powered by innovation and a vast PAN India network.
          </p>
        </div>
      </section>

      {/* Main Services */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12">
            {mainServices.map((service, i) => (
              <motion.div 
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="group"
              >
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mb-8 group-hover:bg-primary group-hover:text-white transition-all duration-300">
                  <service.icon size={32} />
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mb-4">{service.title}</h3>
                <p className="text-slate-600 mb-6 leading-relaxed">{service.desc}</p>
                <ul className="space-y-3 mb-8">
                  {service.features.map((feature, j) => (
                    <li key={j} className="flex items-center gap-2 text-sm font-medium text-slate-500">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <button className="text-primary font-bold flex items-center gap-2 hover:gap-3 transition-all">
                  Inquire Now <ArrowRight size={18} />
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Godown Services */}
      <section className="py-24 bg-slate-50">
        <div className="container mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
            <h2 className="text-sm font-black text-primary uppercase tracking-widest">Specialized Support</h2>
            <h3 className="text-4xl font-bold text-slate-900">Godown & Handling Services</h3>
            <p className="text-slate-500">Advanced facility management and cargo handling solutions for maximum efficiency.</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
            {godownServices.map((service, i) => (
              <div key={i} className="bg-white p-8 rounded-3xl border border-slate-100 text-center space-y-4 hover:shadow-xl hover:shadow-slate-200/50 transition-all">
                <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center text-primary mx-auto">
                  <service.icon size={24} />
                </div>
                <p className="text-sm font-bold text-slate-800 leading-tight">{service.title}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="bg-primary rounded-[3rem] p-12 md:p-20 text-white overflow-hidden relative">
            <div className="absolute bottom-0 right-0 w-1/3 h-full bg-white/5 -rotate-12 translate-y-1/4" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
              <div className="space-y-8">
                <h2 className="text-4xl font-bold leading-tight">Why Sikka Industries & Logistics is the preferred choice</h2>
                <div className="space-y-6">
                  {[
                    'HACCP Certified Food Grade Facilities',
                    'Advanced AI CCTV & Counting Systems',
                    'Comprehensive PAN India Network',
                    'End-to-End Supply Chain Management',
                    '24/7 Support and Real-time Tracking'
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                        <ClipboardCheck size={14} />
                      </div>
                      <span className="font-medium">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20">
                <h3 className="text-2xl font-bold mb-6">Request a Custom Solution</h3>
                <form className="space-y-4">
                  <input type="text" placeholder="Your Name" className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 outline-none focus:bg-white/20 transition-all placeholder:text-white/50" />
                  <input type="email" placeholder="Email Address" className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 outline-none focus:bg-white/20 transition-all placeholder:text-white/50" />
                  <select className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 outline-none focus:bg-white/20 transition-all text-white/50">
                    <option value="">Select Service</option>
                    <option value="warehousing">Warehousing</option>
                    <option value="transport">Transport</option>
                    <option value="freight">Freight Forwarding</option>
                  </select>
                  <textarea placeholder="Your Message" rows={4} className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 outline-none focus:bg-white/20 transition-all placeholder:text-white/50"></textarea>
                  <button className="w-full bg-white text-primary font-bold py-4 rounded-xl hover:bg-blue-50 transition-all">Send Request</button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
