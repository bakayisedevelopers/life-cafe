import React from 'react';
import { 
  Heart, 
  Award, 
  ShieldCheck, 
  Users, 
  MessageCircle, 
  Sparkles, 
  HeartHandshake,
  Coffee,
  CheckCircle2
} from 'lucide-react';
import { BRAND_PROFILE, VALUES, WHO_WE_SERVE, TEAM_MEMBERS } from '../data/cafeData';
import { ZebraHeaderBorder, ZebraDivider } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';
import { HeroSection } from './HeroSection';
import { QuickHighlights } from './QuickHighlights';

interface AboutSectionProps {
  onNavigate: (tab: string) => void;
  onAddToBasket: (
    item: { id: string; name: string; price: number },
    quantity?: number,
    option?: string
  ) => void;
}

export const AboutSection: React.FC<AboutSectionProps> = ({
  onNavigate,
  onAddToBasket,
}) => {
  return (
    <div className="bg-zinc-50 text-zinc-900 min-h-screen">
      {/* Previous Home Page Showcase & Highlights */}
      <HeroSection onNavigate={onNavigate} onAddToBasket={onAddToBasket} />
      <QuickHighlights onNavigate={onNavigate} />

      <section id="our-story" className="py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Zebra Framed Header Banner */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 shadow-sm overflow-hidden">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-3xl space-y-4">
              <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
                <Heart className="w-4 h-4 text-zinc-900" />
                OUR BRAND PROFILE & HEART
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
                About Life Café
              </h1>
              <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
                Nestled within the heart of New Life Church, Life Café is a welcoming community space where exceptional coffee, wholesome food, genuine connection, and faith naturally come together.
              </p>
            </div>
            
            <div className="p-4 rounded-2xl bg-white border border-zinc-200 shadow-xs shrink-0 self-center">
              <LifeCafeLogo size="xl" className="h-20 w-auto" />
            </div>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Motto / Callout Quote */}
        <div className="p-8 rounded-2xl bg-white border border-zinc-200 mb-12 text-center max-w-4xl mx-auto shadow-sm">
          <HeartHandshake className="w-10 h-10 text-zinc-900 mx-auto mb-3" />
          <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-zinc-900 italic">
            "We believe hospitality is ministry."
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 max-w-2xl mx-auto leading-relaxed font-sans">
            Every cup served, every meal prepared, and every conversation shared is an opportunity to make people feel seen, valued, and welcomed.
          </p>
        </div>

        {/* Mission, Vision & Heart */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-3">
            <span className="text-xs font-mono text-zinc-900 uppercase font-black">OUR MISSION</span>
            <h3 className="text-xl font-bold text-zinc-900">Genuine Hospitality</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-sans">{BRAND_PROFILE.mission}</p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-3">
            <span className="text-xs font-mono text-zinc-900 uppercase font-black">OUR VISION</span>
            <h3 className="text-xl font-bold text-zinc-900">Preferred Community Hub</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-sans">{BRAND_PROFILE.vision}</p>
          </div>

          <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-3">
            <span className="text-xs font-mono text-zinc-900 uppercase font-black">OUR HEART</span>
            <h3 className="text-xl font-bold text-zinc-900">Building Community</h3>
            <p className="text-xs text-zinc-600 leading-relaxed font-sans">{BRAND_PROFILE.heart}</p>
          </div>
        </div>

        <ZebraDivider label="OUR CORE VALUES" />

        {/* Our Values Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {VALUES.map((val, idx) => (
            <div key={idx} className="p-6 rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 transition-all shadow-sm">
              <div className="w-10 h-10 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900 mb-3">
                <Sparkles className="w-5 h-5 text-zinc-900" />
              </div>
              <h3 className="text-lg font-bold text-zinc-900 mb-1">{val.title}</h3>
              <p className="text-xs text-zinc-600 leading-relaxed font-sans">{val.description}</p>
            </div>
          ))}
        </div>

        <ZebraDivider label="WHO WE SERVE" />

        {/* Who We Serve Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
          {WHO_WE_SERVE.map((group, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-white border border-zinc-200 text-center shadow-xs">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 mx-auto mb-2" />
              <h4 className="text-sm font-bold text-zinc-900">{group.title}</h4>
              <p className="text-[11px] text-zinc-500 mt-1 font-sans">{group.description}</p>
            </div>
          ))}
        </div>

        <ZebraDivider label="MEET THE TEAM" />

        {/* Team Members */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
          {TEAM_MEMBERS.map((member) => (
            <div key={member.id} className="rounded-2xl bg-white border border-zinc-200 overflow-hidden shadow-sm">
              <div className="h-56 bg-zinc-100 overflow-hidden">
                <img
                  src={member.image}
                  alt={member.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="p-6 space-y-2">
                <span className="text-[10px] font-mono text-zinc-900 uppercase font-black block">{member.role}</span>
                <h3 className="text-lg font-bold text-zinc-900">{member.name}</h3>
                <p className="text-xs text-zinc-600 leading-relaxed font-sans">{member.bio}</p>
                <div className="pt-2 text-[11px] text-zinc-700 font-mono">
                  ☕ Favorite: {member.favoriteDrink}
                </div>
              </div>
            </div>
          ))}
        </div>

        </div>
      </section>

      {/* Quick Teaser for Menu */}
      <div className="py-12 bg-white border-t border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <span className="text-amber-600 font-mono text-xs uppercase tracking-widest font-extrabold">
            EXPLORE THE CAFÉ
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-extrabold text-zinc-900">
            Discover Our Signature Menu
          </h2>
          <p className="text-zinc-600 text-sm max-w-2xl mx-auto font-sans">
            From our famous Life Breakfast and spicy chicken livers to artisan Dirty Chais and loaded social snacks.
          </p>

          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <button
              onClick={() => {
                onNavigate('menu');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 rounded-xl bg-black text-white font-extrabold text-sm shadow-lg hover:bg-zinc-800 transition-all transform hover:-translate-y-0.5"
            >
              View All Food Items
            </button>
            <button
              onClick={() => {
                onNavigate('drinks');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="px-6 py-3 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900 font-bold text-sm hover:bg-zinc-200 transition-all"
            >
              View Coffee & Drinks
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
