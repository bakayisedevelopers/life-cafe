import React, { useState, useEffect } from 'react';
import { 
  Coffee, 
  Menu as MenuIcon, 
  X, 
  Phone, 
  MapPin, 
  ShoppingBag, 
  Calendar,
  Wifi
} from 'lucide-react';
import { BRAND_PROFILE } from '../data/cafeData';
import { ZebraHeaderBorder } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  basketCount: number;
  onOpenBasket: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  setActiveTab, 
  basketCount,
  onOpenBasket 
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { id: 'home', label: 'Home' },
    { id: 'menu', label: 'Our Menu' },
    { id: 'drinks', label: 'Signature Drinks' },
    { id: 'catering', label: 'Functions & Catering' },
    { id: 'events', label: 'Events' },
    { id: 'gallery', label: 'Gallery' },
    { id: 'about', label: 'About Us' },
    { id: 'contact', label: 'Contact' },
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
            <div className="flex items-center gap-2 sm:gap-3 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs shadow-xs">
              <span className="flex items-center gap-1.5 text-emerald-900 font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Open Now
              </span>
              <span className="text-emerald-300">•</span>
              <span className="flex items-center gap-1.5 text-zinc-700 font-medium">
                <Wifi className="w-3.5 h-3.5 text-zinc-800" />
                Free WiFi
              </span>
            </div>

            {/* Right Side Header Items */}
            <div className="flex items-center gap-3 sm:gap-6">
              {/* Inquiry List Trigger */}
              <button
                onClick={onOpenBasket}
                className="flex items-center gap-2 text-zinc-700 hover:text-black transition-colors focus:outline-none relative py-1.5"
                title="View Inquiry List"
              >
                <ShoppingBag className="w-5 h-5 text-zinc-800 hover:text-black transition-colors" />
                <span className="hidden sm:inline-block text-sm font-bold tracking-wide text-zinc-900">
                  Inquiry List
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
                className="p-2 rounded-xl text-zinc-800 hover:text-black hover:bg-zinc-100 transition-all focus:outline-none select-none border border-zinc-200"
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
      </header>

      {/* Modern Navigation Menu Overlay (Light Theme, Vertical Scrollable, Scrollbar Hidden) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 bg-white/98 backdrop-blur-3xl flex flex-col justify-center items-center p-6 overflow-hidden">
          {/* Scrollable Container inside Overlay */}
          <div className="w-full max-w-lg mx-auto flex flex-col justify-start items-center overflow-y-auto overflow-x-hidden max-h-[85vh] py-8 space-y-8 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            
            <p className="text-[11px] font-mono text-zinc-900 uppercase tracking-widest font-black mb-2">
              Explore Life Café
            </p>

            <nav className="flex flex-col space-y-5 text-center w-full">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavClick(item.id)}
                    className={`text-center text-2xl sm:text-4xl font-serif tracking-tight transition-all py-1.5 cursor-pointer block select-none focus:outline-none ${
                      isActive 
                        ? 'text-black font-black scale-105 underline decoration-zinc-900 decoration-2' 
                        : 'text-zinc-500 hover:text-zinc-900 hover:scale-102'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="pt-8 border-t border-zinc-200 w-full text-center space-y-4">
              <button
                onClick={() => handleNavClick('catering')}
                className={`text-center text-sm tracking-widest uppercase font-mono block mx-auto focus:outline-none transition-colors ${
                  activeTab === 'catering' ? 'text-black font-extrabold' : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                Book Function & Catering
              </button>

              <p className="text-[11px] text-zinc-500 font-mono tracking-wider">
                Call: {BRAND_PROFILE.phone} • Pretoria, GP
              </p>
            </div>

          </div>
        </div>
      )}
    </>
  );
};
