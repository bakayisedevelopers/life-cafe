import React, { useState, useEffect } from 'react';
import { 
  Coffee, 
  Menu as MenuIcon, 
  X, 
  Phone, 
  MapPin, 
  ShoppingBag, 
  Calendar,
  Wifi,
  UserRound
} from 'lucide-react';
import { BRAND_PROFILE } from '../data/cafeData';
import { ZebraHeaderBorder } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';
import { useCafeOpenStatus } from '../useCafeOpenStatus';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  basketCount: number;
  onOpenBasket: () => void;
  onOpenBooking: () => void;
  onOpenAccount: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  setActiveTab, 
  basketCount,
  onOpenBasket,
  onOpenBooking,
  onOpenAccount,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cafeIsOpen = useCafeOpenStatus();

  const primaryNavItems = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Our Menu' },
    { id: 'drinks', label: 'Signature Drinks' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact' },
  ];

  const otherServicesItems = [
    { id: 'venue', label: 'Venue', subtitle: 'Private spaces, meetings & gatherings' },
    { id: 'catering', label: 'Catering', subtitle: 'Gourmet platters & barista coffee bar' },
  ];

  // Lock background scroll when overlay is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleNavClick = (id: string) => {
    setActiveTab(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-zinc-200 shadow-sm w-full text-zinc-900">
        {/* Top Zebra Accent Border */}
        <ZebraHeaderBorder height="5px" />

        {/* Primary Horizontal Header */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between h-12">
            
            {/* Official Logo */}
            <button 
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-2 text-left group focus:outline-none animate-fadeIn shrink-0"
              title="Life Café Home"
            >
              <div className="h-11 px-2.5 py-1 rounded-xl bg-white border border-zinc-200 shadow-xs flex items-center justify-center group-hover:border-black transition-colors">
                <LifeCafeLogo size="md" className="h-8 w-auto" />
              </div>
            </button>

            {/* Center Status Indicators - Visible clearly in Navbar */}
            <div className={`flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-full border text-xs shadow-xs ${cafeIsOpen ? 'bg-emerald-50 border-emerald-200' : 'bg-zinc-100 border-zinc-200'}`}>
              <span className={`flex items-center gap-1.5 font-bold ${cafeIsOpen ? 'text-emerald-900' : 'text-zinc-700'}`}>
                <span className={`w-2 h-2 rounded-full ${cafeIsOpen ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} />
                {cafeIsOpen ? 'Open Now' : 'Closed'}
              </span>
              <span className="text-emerald-300">•</span>
              <span className="flex items-center gap-1.5 text-zinc-700 font-medium">
                <Wifi className="w-3.5 h-3.5 text-zinc-800" />
                Free WiFi
              </span>
            </div>

            {/* Right Side Header Items */}
            <div className="flex items-center gap-3 sm:gap-6">
              <button onClick={onOpenAccount} className="flex items-center gap-1.5 rounded-xl border border-zinc-300 px-2.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100 sm:px-3" title="Account and order history">
                <UserRound className="h-4 w-4" /><span className="hidden md:inline">Account</span>
              </button>
              <button onClick={onOpenBooking} className="flex items-center gap-1.5 rounded-xl border border-zinc-300 px-2.5 py-2 text-xs font-bold text-zinc-800 hover:bg-zinc-100 sm:px-3" title="Reserve a table">
                <Calendar className="h-4 w-4" /><span className="hidden md:inline">Reserve</span>
              </button>
              {/* Cart Trigger */}
              <button
                onClick={onOpenBasket}
                className="flex items-center gap-2 text-zinc-700 hover:text-black transition-colors focus:outline-none relative py-1.5"
                title="View Cart"
              >
                <ShoppingBag className="w-5 h-5 text-zinc-800 hover:text-black transition-colors" />
                <span className="hidden sm:inline-block text-sm font-bold tracking-wide text-zinc-900">
                  Cart
                </span>
                {basketCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 w-4 h-4 bg-black text-white font-black text-[9px] rounded-full flex items-center justify-center shadow-md">
                    {basketCount}
                  </span>
                )}
              </button>

              {/* Toggle Overlay Button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-zinc-800 hover:text-black hover:bg-zinc-100 transition-all focus:outline-none select-none border border-zinc-200"
                aria-label="Toggle Navigation Overlay"
              >
                {mobileMenuOpen ? (
                  <X className="w-6 h-6 text-zinc-900" />
                ) : (
                  <MenuIcon className="w-6 h-6 text-zinc-900" />
                )}
              </button>
            </div>

          </div>
        </div>
        <nav aria-label="Desktop navigation" className="hidden lg:flex items-center justify-center gap-1 border-t border-zinc-200/80 px-4 py-1.5">
          {[...primaryNavItems, ...otherServicesItems].map((item) => <button key={item.id} type="button" onClick={() => handleNavClick(item.id)} aria-current={activeTab === item.id ? 'page' : undefined} className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${activeTab === item.id ? 'bg-black text-white' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950'}`}>{item.label}</button>)}
        </nav>
      </header>

      {/* Modern Transparent Frosted-Glass Navigation Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/55 backdrop-blur-2xl flex flex-col justify-center items-center p-4 sm:p-6 pt-20 overflow-hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full max-w-md mx-auto rounded-3xl bg-white/10 backdrop-blur-xl border border-white/15 shadow-2xl p-6 sm:p-7 text-white max-h-[82dvh] overflow-y-auto overflow-x-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <p className="text-[11px] font-mono text-zinc-300 uppercase tracking-[0.2em] font-semibold">
                Explore Life Café
              </p>
              <span className="text-[11px] font-mono text-amber-400">Witbank</span>
            </div>

            <nav className="flex flex-col space-y-1.5 w-full" aria-label="Main navigation">
              {primaryNavItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`w-full flex items-center justify-between px-4 py-2.5 rounded-2xl text-left transition-all cursor-pointer select-none focus:outline-none ${
                      isActive
                        ? 'bg-white/15 border border-white/20 text-white font-bold'
                        : 'text-zinc-200 hover:bg-white/10 hover:text-white border border-transparent'
                    }`}
                  >
                    <span className="font-serif text-xl sm:text-2xl tracking-tight">
                      {item.label}
                    </span>
                    {isActive && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-white/15 space-y-2.5 w-full">
              <p className="px-1 text-[11px] font-mono text-amber-400 uppercase tracking-[0.2em] font-semibold">
                Other Services
              </p>
              <div className="flex flex-col space-y-2">
                {otherServicesItems.map((service) => {
                  const isActive = activeTab === service.id;
                  return (
                    <button
                      key={service.id}
                      onClick={() => handleNavClick(service.id)}
                      className={`w-full px-4 py-3 rounded-2xl text-left transition-all flex items-center justify-between gap-3 border ${
                        isActive
                          ? 'bg-white/15 border-white/25 text-white'
                          : 'bg-white/8 hover:bg-white/15 border-white/10 text-zinc-100'
                      }`}
                    >
                      <div>
                        <p className="font-serif text-lg sm:text-xl text-white leading-tight">
                          {service.label}
                        </p>
                        <p className="text-[11px] text-zinc-300 mt-0.5">
                          {service.subtitle}
                        </p>
                      </div>
                      {isActive && (
                        <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-white/15 w-full flex flex-col items-center gap-3 text-center">
              <button onClick={() => { setMobileMenuOpen(false); onOpenAccount(); }} className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/20 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors">
                <UserRound className="w-4 h-4" /> Account &amp; orders
              </button>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenBasket();
                }}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-200 text-black text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg transition-colors"
              >
                <ShoppingBag className="w-4 h-4" />
                View Cart ({basketCount})
              </button>

              <p className="text-[11px] text-zinc-300 font-mono tracking-wider">
                {BRAND_PROFILE.phone} · {BRAND_PROFILE.location}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
