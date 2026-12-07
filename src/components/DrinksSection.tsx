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
import { CoffeeDrink } from '../types';
import { ZebraHeaderBorder, ZebraDivider } from './ZebraBorder';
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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLiveCoffeeDrinks()
      .then((drinks) => {
        if (active) {
          setLiveDrinks(drinks);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allDrinks = liveDrinks;

  const featuredDrink = useMemo(() => {
    return (
      allDrinks.find((d) => d.name.toLowerCase().includes('dirty chai')) ||
      allDrinks.find((d) => d.isSignature) ||
      allDrinks[0]
    );
  }, [allDrinks]);

  const recommendedDrink = React.useMemo(() => {
    if (allDrinks.length === 0) return undefined;
    if (quizMilk === 'spiced') {
      return allDrinks.find(d => d.name.toLowerCase().includes('dirty chai')) || allDrinks[0];
    }
    if (quizTemp === 'iced') {
      return allDrinks.find(d => d.temp === 'iced' || d.temp === 'both') || allDrinks[0];
    }
    if (quizCaffeine === 'high') {
      return allDrinks.find(d => d.caffeineLevel === 'high') || allDrinks[0];
    }
    return allDrinks.find(d => d.name.toLowerCase().includes('cappuccino')) || allDrinks[0];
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

            {/* Featured Drink Highlight Card */}
            <div className="lg:col-span-5 relative">
              {featuredDrink ? (
                <div className="rounded-2xl bg-zinc-900 text-white border border-zinc-800 p-4 shadow-xl relative overflow-hidden">
                  <div className="relative h-56 rounded-xl overflow-hidden mb-3 bg-black flex items-center justify-center">
                    {featuredDrink.image ? (
                      <img
                        src={featuredDrink.image}
                        alt={featuredDrink.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <Coffee className="w-12 h-12 text-zinc-500" />
                    )}
                    <div className="absolute top-2 right-2 px-3 py-1 rounded-full bg-white text-black font-extrabold text-xs">
                      R{featuredDrink.price}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] font-mono text-zinc-300 uppercase font-black">OUR MOST LOVED DRINK</span>
                    <h3 className="text-lg font-bold text-white">{featuredDrink.name}</h3>
                    <p className="text-xs text-zinc-300 font-sans">
                      {featuredDrink.description}
                    </p>
                  </div>

                  <button
                    onClick={() => handleAdd(featuredDrink)}
                    className="w-full mt-3 py-2.5 rounded-xl bg-white text-black font-extrabold text-xs hover:bg-zinc-200 transition-all flex items-center justify-center gap-1.5 shadow-md"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    Order {featuredDrink.name} (R{featuredDrink.price})
                  </button>
                </div>
              ) : (
                <div className="rounded-2xl bg-zinc-100 border border-zinc-200 p-8 h-80 flex flex-col items-center justify-center text-center gap-2">
                  <Coffee className="w-10 h-10 text-zinc-400" />
                  <p className="text-xs font-mono text-zinc-500">
                    {loading ? 'Loading featured drink...' : 'No featured drink published yet'}
                  </p>
                </div>
              )}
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
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-72 rounded-2xl bg-white border border-zinc-200 animate-pulse"
              />
            ))}
          </div>
        ) : filteredDrinks.length === 0 ? (
          <div className="text-center py-14 px-6 rounded-2xl bg-white border border-zinc-200 mb-12">
            <Coffee className="w-10 h-10 text-zinc-400 mx-auto mb-2" />
            <h3 className="text-base font-bold text-zinc-900">No drinks found</h3>
            <p className="text-xs text-zinc-600 mt-1">
              Try switching the temperature filter or check back soon.
            </p>
          </div>
        ) : (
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
        )}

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
          {recommendedDrink && (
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
          )}

        </div>

      </div>
    </section>
  );
};
