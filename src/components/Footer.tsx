import React from 'react';
import { Coffee, MapPin, Phone, Mail, Heart, ArrowUp } from 'lucide-react';
import { BRAND_PROFILE } from '../data/cafeData';
import { ZebraHeaderBorder } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';

interface FooterProps {
  onNavigate: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-white text-zinc-600 border-t border-zinc-200 relative z-10 pb-16 md:pb-6">
      <ZebraHeaderBorder height="14px" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          
          {/* Brand Info */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="h-12 px-3 py-1.5 rounded-xl bg-white border border-zinc-200 shadow-xs flex items-center justify-center">
                <LifeCafeLogo size="lg" className="h-9 w-auto" />
              </div>
            </div>

            <p className="text-xs text-zinc-600 leading-relaxed max-w-sm font-sans">
              {BRAND_PROFILE.secondaryTagline}
            </p>

            <p className="text-[11px] font-mono text-zinc-500">
              {BRAND_PROFILE.legalName}
            </p>

            <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 text-xs space-y-1">
              <span className="text-zinc-900 font-bold block">Free Guest Wi-Fi</span>
              <span className="font-sans">Network: <strong className="text-zinc-900 font-mono">{BRAND_PROFILE.wifiName}</strong></span>
            </div>
          </div>

          {/* Quick Navigation Links */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-mono uppercase font-black text-zinc-900 tracking-wider">Quick Navigation</h4>
            <ul className="space-y-2 text-xs font-sans">
              {[
                { id: 'home', label: 'Home' },
                { id: 'menu', label: 'Our Full Menu & Prices' },
                { id: 'drinks', label: 'Signature Dirty Chai & Drinks' },
                { id: 'catering', label: 'Functions & Catering' },
                { id: 'events', label: 'Community Events' },
                { id: 'gallery', label: 'Photo Gallery' },
                { id: 'about', label: 'About Us & Heart' },
                { id: 'contact', label: 'Contact & Directions' },
              ].map(link => (
                <li key={link.id}>
                  <button
                    onClick={() => {
                      onNavigate(link.id);
                      scrollToTop();
                    }}
                    className="hover:text-zinc-900 hover:font-bold transition-colors text-zinc-600"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact & Hours */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-mono uppercase font-black text-zinc-900 tracking-wider">Hours & Location</h4>
            <div className="space-y-2 text-xs font-sans">
              <p className="text-zinc-800 flex items-start gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-zinc-900 shrink-0 mt-0.5" />
                {BRAND_PROFILE.location}
              </p>
              <p className="text-zinc-600 pl-5">
                {BRAND_PROFILE.address}
              </p>
              <p className="text-zinc-800 flex items-center gap-1.5 pt-1">
                <Phone className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                {BRAND_PROFILE.phone}
              </p>
              <p className="text-zinc-800 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                {BRAND_PROFILE.email}
              </p>
            </div>

            <div className="pt-2 text-[11px] text-zinc-500 font-mono">
              Mon-Fri: 07:00-17:00 | Sat: 08:00-16:00 | Sun: 08:00-14:00
            </div>
          </div>

        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-8 pt-6 border-t border-zinc-200 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-4 font-sans">
          <p>© {new Date().getFullYear()} Life Café (New Life Ministries T/A Life Café). All rights reserved.</p>
          
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1 text-[11px]">
              Made with <Heart className="w-3 h-3 text-red-500 fill-red-500" /> for Life Café
            </span>

            <button
              onClick={scrollToTop}
              className="p-2 rounded-lg bg-zinc-100 border border-zinc-200 text-zinc-700 hover:text-black hover:bg-zinc-200 transition-colors"
              title="Back to top"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

      <ZebraHeaderBorder height="12px" />
    </footer>
  );
};
