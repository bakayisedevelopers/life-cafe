import React, { useEffect, useMemo, useState } from 'react';
import { 
  Sparkles, 
  Coffee, 
  Flame, 
  Check, 
  Plus, 
  Info, 
  Compass, 
  Thermometer, 
  Zap,
  ShoppingBag
} from 'lucide-react';
import { COFFEE_DRINKS } from '../data/menuData';
import { CoffeeDrink } from '../types';
import { ZebraHeaderBorder, ZebraDivider } from './ZebraBorder';
import signatureDirtyChaiImg from '../assets/images/signature_dirty_chai_1785517600656.jpg';
import { fetchLiveCoffeeDrinks } from '../firebase';

interface DrinksSectionProps {
  onAddToBasket: (drink: CoffeeDrink) => void;
}

export const DrinksSection: React.FC<DrinksSectionProps> = ({ onAddToBasket }) => {
  const [selectedTemp, setSelectedTemp] = useState<'all' | 'hot' | 'iced'>('all');
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});

  // Interactive Coffee Quiz state
  const [quizTemp, setQuizTemp] = useState<'hot' | 'iced'>('hot');
  const [quizCaffeine, setQuizCaffeine] = useState<'high' | 'medium' | 'decaf'>('high');
  const [quizMilk, setQuizMilk] = useState<'steamed' | 'spiced' | 'black'>('spiced');
  const [liveDrinks, setLiveDrinks] = useState<CoffeeDrink[]>([]);

  useEffect(() => {
    let active = true;
    fetchLiveCoffeeDrinks().then((drinks) => {
      if (active && drinks.length > 0) {
        setLiveDrinks(drinks);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const allDrinks = useMemo(() => {
    if (liveDrinks.length === 0) return COFFEE_DRINKS;
    const seenNames = new Set(liveDrinks.map((d) => d.name.trim().toLowerCase()));
    const remainingStatic = COFFEE_DRINKS.filter(
      (drink) => !seenNames.has(drink.name.trim().toLowerCase())
    );
    return [...liveDrinks, ...remainingStatic];
  }, [liveDrinks]);

  const recommendedDrink = React.useMemo(() => {
    if (quizMilk === 'spiced') {
      return allDrinks.find(d => d.id === 'dirty-chai' || d.name.toLowerCase().includes('dirty chai')) || allDrinks[0];
    }
    if (quizTemp === 'iced') {
      return allDrinks.find(d => d.temp === 'iced') || allDrinks[4] || allDrinks[0];
    }
    if (quizCaffeine === 'high') {
      return allDrinks.find(d => d.id === 'flat-white' || d.caffeineLevel === 'high') || allDrinks[2] || allDrinks[0];
    }
    return allDrinks.find(d => d.id === 'cappuccino-superpower') || allDrinks[1] || allDrinks[0];
  }, [allDrinks, quizTemp, quizCaffeine, quizMilk]);

  const filteredDrinks = allDrinks.filter(d => {
    if (selectedTemp === 'all') return true;
    return d.temp === selectedTemp || d.temp === 'both';
  });

  const handleAdd = (drink: CoffeeDrink) => {
    onAddToBasket(drink);
    setAddedIds(prev => ({ ...prev, [drink.id]: true }));
    setTimeout(() => {
      setAddedIds(prev => ({ ...prev, [drink.id]: false }));
    }, 1500);
  };

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Hero Banner with Zebra border */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 overflow-hidden shadow-sm">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            
            <div className="lg:col-span-7 space-y-4">
              <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-zinc-900" />
                SIGNATURE DRINKS & COFFEE BAR
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
                Artisan Coffee & <br />
                <span className="text-zinc-900 underline decoration-zinc-900 decoration-2">Signature Dirty Chai</span>
              </h1>
              <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
                Every espresso shot is pulled from 100% Arabica beans with precision extraction. Try our house favorite Dirty Chai – authentic spiced tea infused with rich double espresso.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-700">
                <span className="px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 font-medium">
                  🥛 Milk Choices: Full Cream, Low Fat, Oat (+R12), Almond (+R12)
                </span>
                <span className="px-3 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 font-medium">
                  🍯 Syrups: Vanilla, Caramel, Hazelnut (+R8)
                </span>
              </div>
            </div>

            {/* Featured Dirty Chai Highlight Card */}
            <div className="lg:col-span-5 relative">
              <div className="rounded-2xl bg-zinc-900 text-white border border-zinc-800 p-4 shadow-xl relative overflow-hidden">
                <div className="relative h-56 rounded-xl overflow-hidden mb-3 bg-black">
                  <img
                    src={signatureDirtyChaiImg}
                    alt="Signature Dirty Chai"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-2 right-2 px-3 py-1 rounded-full bg-white text-black font-extrabold text-xs">
                    R45
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-zinc-300 uppercase font-black">OUR MOST LOVED DRINK</span>
                  <h3 className="text-lg font-bold text-white">Signature Dirty Chai Latte</h3>
                  <p className="text-xs text-zinc-300 font-sans">
                    Authentic spiced chai, double espresso shot, micro-foamed milk & cinnamon dust.
                  </p>
                </div>

                <button
                  onClick={() => handleAdd(COFFEE_DRINKS[0])}
                  className="w-full mt-3 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-zinc-200 transition-all flex items-center justify-center gap-1.5 shadow-md"
                >
                  <ShoppingBag className="w-4 h-4" />
                  Order Dirty Chai (R45)
                </button>
              </div>
            </div>

          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Temperature Filter Tabs */}
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4 mb-8">
          <h2 className="font-serif text-2xl font-bold text-zinc-900 flex items-center gap-2">
            <Coffee className="w-6 h-6 text-zinc-900" />
            Coffee & Beverage Menu
          </h2>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedTemp('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedTemp === 'all' ? 'bg-black text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              All Drinks
            </button>
            <button
              onClick={() => setSelectedTemp('hot')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedTemp === 'hot' ? 'bg-black text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Hot Drinks ☕
            </button>
            <button
              onClick={() => setSelectedTemp('iced')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedTemp === 'iced' ? 'bg-black text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Iced & Cold 🧊
            </button>
          </div>
        </div>

        {/* Drinks Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {filteredDrinks.map((drink) => {
            const isAdded = !!addedIds[drink.id];
            return (
              <div
                key={drink.id}
                className="rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 p-5 transition-all hover:-translate-y-1 shadow-sm flex flex-col justify-between"
              >
                <div>
                  {drink.image && (
                    <div className="h-44 rounded-xl overflow-hidden mb-4 bg-zinc-100">
                      <img
                        src={drink.image}
                        alt={drink.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                  )}

                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {drink.isSignature && (
                        <span className="text-[10px] font-mono text-zinc-900 uppercase font-black block mb-1">
                          ★ House Signature
                        </span>
                      )}
                      <h3 className="text-lg font-bold text-zinc-900">{drink.name}</h3>
                    </div>
                    <span className="text-base font-extrabold text-white bg-black px-2.5 py-1 rounded-lg shadow-xs">
                      R{drink.price}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-600 mt-2 leading-relaxed font-sans">
                    {drink.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {drink.flavorNotes.map((note, i) => (
                      <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 border border-zinc-200 font-mono">
                        {note}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-600 flex items-center gap-1 font-mono">
                    <Zap className="w-3.5 h-3.5 text-zinc-900" />
                    Caffeine: {drink.caffeineLevel}
                  </span>

                  <button
                    onClick={() => handleAdd(drink)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 ${
                      isAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-black text-white hover:bg-zinc-800'
                    }`}
                  >
                    {isAdded ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {isAdded ? 'Added' : 'Add to Inquiry'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <ZebraDivider label="INTERACTIVE COFFEE FINDER" />

        {/* Interactive Coffee Quiz Widget */}
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-zinc-200 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 rounded-xl bg-zinc-100 text-zinc-900 border border-zinc-200">
              <Compass className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-zinc-900">Find Your Ideal Drink Match</h3>
              <p className="text-xs text-zinc-600 font-sans">Answer 3 quick preferences to find your perfect cup today.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
            {/* Step 1: Temp */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-900 uppercase font-mono flex items-center gap-1">
                <Thermometer className="w-3.5 h-3.5" /> Temperature
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setQuizTemp('hot')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizTemp === 'hot' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Hot ☕
                </button>
                <button
                  onClick={() => setQuizTemp('iced')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizTemp === 'iced' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Iced 🧊
                </button>
              </div>
            </div>

            {/* Step 2: Flavor Profile */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-900 uppercase font-mono flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> Flavor Profile
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setQuizMilk('spiced')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizMilk === 'spiced' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Spiced Chai
                </button>
                <button
                  onClick={() => setQuizMilk('steamed')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizMilk === 'steamed' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Velvety Milk
                </button>
              </div>
            </div>

            {/* Step 3: Strength */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-900 uppercase font-mono flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Caffeine Kick
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setQuizCaffeine('high')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizCaffeine === 'high' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Double Shot
                </button>
                <button
                  onClick={() => setQuizCaffeine('medium')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    quizCaffeine === 'medium' ? 'bg-black text-white border-black' : 'bg-zinc-100 text-zinc-700 border-zinc-200'
                  }`}
                >
                  Standard
                </button>
              </div>
            </div>
          </div>

          {/* Recommendation Result Card */}
          <div className="p-4 rounded-xl bg-zinc-900 text-white border border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[10px] font-mono text-zinc-300 uppercase font-black">YOUR MATCH</span>
              <h4 className="text-lg font-bold text-white">{recommendedDrink.name} (R{recommendedDrink.price})</h4>
              <p className="text-xs text-zinc-300 font-sans">{recommendedDrink.description}</p>
            </div>

            <button
              onClick={() => handleAdd(recommendedDrink)}
              className="px-5 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-zinc-200 shrink-0"
            >
              Order My Match
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
