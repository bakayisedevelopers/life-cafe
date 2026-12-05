import React from 'react';
import { Coffee, Utensils, Users, Wifi, Heart, ShieldCheck } from 'lucide-react';
import { ZebraDivider } from './ZebraBorder';

export const QuickHighlights: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const highlights = [
    {
      icon: Coffee,
      title: 'Signature Dirty Chai & Coffee',
      desc: 'Authentic spiced chai paired with double espresso and velvety micro-foam, plus traditional espresso favorites.'
    },
    {
      icon: Utensils,
      title: 'Fresh Wholesome Food',
      desc: 'Hearty all-day breakfasts, spicy chicken livers, quesadillas, and tramezzinis on signature homemade bread.'
    },
    {
      icon: Wifi,
      title: 'Business-Friendly Workspace',
      desc: 'Free high-speed Wi-Fi (LifeCafe_Guest_Free), power nooks, and comfortable seating for meetings & remote work.'
    },
    {
      icon: Users,
      title: 'Genuine Sense of Community',
      desc: 'A vibrant gathering hub for families, professionals, church groups, students, and local entrepreneurs.'
    },
    {
      icon: Heart,
      title: 'Faith-Inspired Hospitality',
      desc: 'Hospitality as ministry: warm smiles, peaceful atmosphere, and faith that is present, never pressured.'
    },
    {
      icon: ShieldCheck,
      title: 'Excellence & Integrity',
      desc: 'Every cup served and meal prepared is crafted with care, quality ingredients, and intentional hospitality.'
    }
  ];

  return (
    <section className="py-12 bg-zinc-100 border-y border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center max-w-3xl mx-auto mb-10">
          <p className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black">
            WHAT MAKES US DIFFERENT
          </p>
          <h2 className="font-serif text-2xl sm:text-4xl font-extrabold text-zinc-900 mt-1">
            More Than A Coffee Shop
          </h2>
          <p className="text-zinc-600 text-sm sm:text-base mt-2 font-sans">
             Nestled inside New Life Church, we offer an inviting haven where quality coffee and life-giving connections meet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {highlights.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div 
                key={idx}
                className="p-6 rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 transition-all hover:-translate-y-1 group shadow-sm"
              >
                <div className="w-12 h-12 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-900 mb-4 group-hover:bg-black group-hover:text-white transition-colors">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-zinc-900 mb-2">
                  {item.title}
                </h3>
                <p className="text-sm text-zinc-600 leading-relaxed font-sans">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>

        <ZebraDivider label="OUR STORY & MISSION" />

        {/* Story Snippet Card */}
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-zinc-200 text-left flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm">
          <div className="space-y-3 max-w-3xl">
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-zinc-900">
              "Every cup served is an opportunity to make people feel seen, valued, and welcomed."
            </h3>
            <p className="text-sm text-zinc-600 leading-relaxed font-sans">
              Whether you are stopping in for your morning coffee, meeting a client, catching up with friends, enjoying a quiet moment with God, or working remotely for the day, Life Café offers an atmosphere where everyone belongs.
            </p>
          </div>

          <button
            onClick={() => {
              onNavigate('about');
              setTimeout(() => {
                document.getElementById('our-story')?.scrollIntoView({ behavior: 'smooth' });
              }, 50);
            }}
            className="shrink-0 px-6 py-3 rounded-xl bg-black text-white font-extrabold text-sm hover:bg-zinc-800 transition-all shadow-md"
          >
            Read Our Story
          </button>
        </div>

      </div>
    </section>
  );
};
