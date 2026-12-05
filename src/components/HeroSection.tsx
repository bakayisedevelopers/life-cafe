import React, { useState, useEffect, useMemo } from 'react';
import { 
  Coffee, 
  MapPin, 
  Clock, 
  ArrowRight, 
  Sparkles, 
  Utensils, 
  ChevronRight,
  ChevronLeft,
  Percent,
  Star,
  Plus,
  Check,
  Pause,
  Play
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ZebraHeaderBorder } from './ZebraBorder';
import { LifeCafeLogo } from './Logo';
import signatureDirtyChaiImg from '../assets/images/signature_dirty_chai_1785517600656.jpg';

export interface HeroDishSlide {
  id: string;
  name: string;
  categoryTag: string;
  isDiscounted: boolean;
  originalPrice?: number;
  price: number;
  discountPercentage?: string;
  badgeText: string;
  description: string;
  image: string;
  type: 'top' | 'discounted';
}

export const ALL_SHOWCASE_SLIDES: HeroDishSlide[] = [
  {
    id: 'life-breakfast',
    name: 'Life Breakfast',
    categoryTag: 'TOP SELLER • SIGNATURE',
    isDiscounted: false,
    price: 89,
    badgeText: 'Top Rated Dish',
    description: '2 eggs, 2 rashers of bacon, 2 mini cheese grillers, grilled tomato & signature homemade bread.',
    image: 'https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&q=80&w=800',
    type: 'top'
  },
  {
    id: 'chicken-quesadilla-combo',
    name: 'Chicken Quesadilla Special',
    categoryTag: 'DAILY DISCOUNT • 15% OFF',
    isDiscounted: true,
    originalPrice: 129,
    price: 109,
    discountPercentage: '15% OFF',
    badgeText: 'Save R20 Special',
    description: 'Sizzling chicken, bell peppers, onions, 2 melted cheeses & Life sauce in a toasted tortilla wrap.',
    image: 'https://images.unsplash.com/photo-1599974579688-8dbdd335c77f?auto=format&fit=crop&q=80&w=800',
    type: 'discounted'
  },
  {
    id: 'sunrise-avo-combo',
    name: 'Sunrise Avo & Coffee Combo',
    categoryTag: 'BREAKFAST DEAL • 18% OFF',
    isDiscounted: true,
    originalPrice: 93,
    price: 75,
    discountPercentage: '18% OFF',
    badgeText: 'Morning Special',
    description: 'Toasted homemade bread with spiced avo mash & fried egg paired with your choice of hot coffee.',
    image: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&q=80&w=800',
    type: 'discounted'
  },
  {
    id: 'double-up-burger',
    name: 'Double Up Stack Burger',
    categoryTag: 'FEAST DEAL • SAVE R20',
    isDiscounted: true,
    originalPrice: 149,
    price: 129,
    discountPercentage: 'SAVE R20',
    badgeText: 'Mega Feast Deal',
    description: '2 beef or chicken patties, 2 eggs, 2 bacon rashers, 2 cheese slices & 120g golden chips.',
    image: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&q=80&w=800',
    type: 'discounted'
  },
  {
    id: 'bacon-avo-tramezzini',
    name: 'Bacon, Avo & Feta Tramezzini',
    categoryTag: 'TOP DISH • GOURMET',
    isDiscounted: false,
    price: 149,
    badgeText: 'Customer Favorite',
    description: 'Italian toasted flatbread stuffed with bacon, avocado, creamy feta & melted mozzarella.',
    image: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&q=80&w=800',
    type: 'top'
  },
  {
    id: 'dirty-chai',
    name: 'Signature Dirty Chai Latte',
    categoryTag: 'TOP DRINK • CHEF\'S CHOICE',
    isDiscounted: false,
    price: 45,
    badgeText: '#1 Drink Favorite',
    description: 'Authentic spiced chai with a double shot of specialty espresso and silky micro-foamed milk.',
    image: signatureDirtyChaiImg,
    type: 'top'
  },
  {
    id: 'gourmet-beef-burger',
    name: 'Life Signature Beef Burger',
    categoryTag: 'TOP SELLER • CHEF\'S SPECIAL',
    isDiscounted: false,
    price: 119,
    badgeText: 'Top Favorite',
    description: '150g pure beef patty, bacon, cheddar, gherkins & caramelized onions with crispy golden fries.',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=800',
    type: 'top'
  }
];

interface HeroSectionProps {
  onNavigate: (tab: string) => void;
  onAddToBasket?: (item: { id: string; name: string; price: number }, quantity?: number, option?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, onAddToBasket }) => {
  // Shuffle slides randomly on initial mount
  const slides = useMemo(() => {
    const array = [...ALL_SHOWCASE_SLIDES];
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  }, []);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [addedItemMap, setAddedItemMap] = useState<{ [key: string]: boolean }>({});

  // Autoplay timer effect
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;

    const timer = setInterval(() => {
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, 4500);

    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const handleNext = () => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  };

  const handlePrev = () => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleSelectSlide = (index: number) => {
    setDirection(index > currentIndex ? 1 : -1);
    setCurrentIndex(index);
  };

  const handleQuickAdd = (slide: HeroDishSlide) => {
    if (onAddToBasket) {
      const note = slide.isDiscounted ? `Hero Deal (${slide.discountPercentage || 'Discounted'})` : 'Hero Featured Dish';
      onAddToBasket(
        {
          id: slide.id,
          name: slide.name,
          price: slide.price
        },
        1,
        note
      );

      // Show temporary added checkmark feedback
      setAddedItemMap(prev => ({ ...prev, [slide.id]: true }));
      setTimeout(() => {
        setAddedItemMap(prev => ({ ...prev, [slide.id]: false }));
      }, 1800);
    } else {
      onNavigate('menu');
    }
  };

  const currentSlide = slides[currentIndex] || slides[0];

  const slideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? 250 : -250,
      opacity: 0,
      scale: 0.98
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1
    },
    exit: (dir: number) => ({
      zIndex: 0,
      x: dir < 0 ? 250 : -250,
      opacity: 0,
      scale: 0.98
    })
  };

  return (
    <section className="relative overflow-hidden bg-slate-50 text-zinc-900 pt-4 pb-12 sm:pt-6 sm:pb-16 border-b border-zinc-200">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-6">
        
        {/* 1. Header Section */}
        <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4 text-center sm:text-left">
          <div className="space-y-2">
            <p className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center justify-center sm:justify-start gap-1.5">
              <Sparkles className="w-4 h-4 text-zinc-900" />
              WELCOME TO LIFE CAFÉ
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-black text-zinc-900 tracking-tight leading-[1.15]">
              Where Great Coffee{' '}
              <span className="text-zinc-900 underline decoration-zinc-900 decoration-2">
                Meets Genuine Community
              </span>
            </h1>
          </div>

          <div className="hidden md:flex p-3 rounded-xl bg-white border border-zinc-200 shadow-2xs items-center justify-center shrink-0">
            <LifeCafeLogo size="lg" className="h-14 w-auto" />
          </div>
        </div>

        {/* 2. THE SLIDESHOW SECTION IN ITS ENTIRETY (Placed directly between headline and CTA buttons) */}
        <div 
          className="relative w-full"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
        >
          {/* Outer Frame with Zebra Accents */}
          <div className="relative rounded-2xl overflow-hidden bg-white border border-zinc-200 shadow-xl p-3 sm:p-4">
            
            {/* Top Zebra Accent Line */}
            <ZebraHeaderBorder height="14px" className="rounded-t-lg mb-2" />

            {/* Main Showcase Slide Display */}
            <div className="relative h-80 sm:h-[440px] rounded-xl overflow-hidden bg-zinc-900">
              <AnimatePresence initial={false} custom={direction} mode="wait">
                {currentSlide && (
                  <motion.div
                    key={currentSlide.id}
                    custom={direction}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ duration: 0.4, ease: 'easeInOut' }}
                    className="absolute inset-0 w-full h-full"
                  >
                    {/* Slide Image */}
                    <img
                      src={currentSlide.image}
                      alt={currentSlide.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />

                    {/* Dark Gradient Overlay for High Contrast */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/20" />

                    {/* Top Badges Bar */}
                    <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 z-10">
                      <div className="flex items-center gap-2">
                        {currentSlide.isDiscounted ? (
                          <span className="px-3 py-1 rounded-lg bg-black text-white font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-xl border border-zinc-700">
                            <Percent className="w-3.5 h-3.5 text-white" />
                            {currentSlide.discountPercentage || 'DISCOUNTED'}
                          </span>
                        ) : (
                          <span className="px-3 py-1 rounded-lg bg-white text-black font-extrabold text-xs uppercase tracking-wider flex items-center gap-1 shadow-xl">
                            <Star className="w-3.5 h-3.5 fill-black text-black" />
                            TOP DISH
                          </span>
                        )}

                        <span className="px-2.5 py-1 rounded-lg bg-black/80 text-zinc-200 border border-zinc-700 text-[10px] font-mono uppercase tracking-wider backdrop-blur-md hidden sm:inline-block">
                          {currentSlide.categoryTag}
                        </span>
                      </div>

                      {/* Pause / Resume Controls */}
                      <button
                        onClick={() => setIsPaused(!isPaused)}
                        className="p-1.5 rounded-lg bg-black/70 hover:bg-black text-zinc-300 hover:text-white border border-zinc-700 backdrop-blur-md transition-colors"
                        title={isPaused ? "Resume Autoplay" : "Pause Autoplay"}
                      >
                        {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {/* Bottom Slide Content Overlay */}
                    <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 bg-gradient-to-t from-black via-black/90 to-transparent backdrop-blur-xs space-y-2">
                      
                      <div className="flex items-end justify-between gap-3">
                        <div>
                          <p className="text-[10px] sm:text-xs font-mono text-zinc-300 font-extrabold uppercase tracking-widest">
                            {currentSlide.badgeText}
                          </p>
                          <h3 className="text-xl sm:text-3xl font-serif font-black text-white tracking-tight">
                            {currentSlide.name}
                          </h3>
                        </div>

                        {/* Price Tag */}
                        <div className="text-right shrink-0 bg-zinc-950/90 border border-zinc-700 px-3.5 py-1.5 rounded-xl shadow-xl">
                          {currentSlide.isDiscounted && currentSlide.originalPrice && (
                            <span className="text-xs text-zinc-400 line-through font-mono block">
                              R{currentSlide.originalPrice}
                            </span>
                          )}
                          <span className="text-base sm:text-2xl font-black font-mono text-white">
                            R{currentSlide.price}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-zinc-300 line-clamp-2 font-sans max-w-3xl">
                        {currentSlide.description}
                      </p>

                      {/* Quick Add / Actions */}
                      <div className="pt-2 flex items-center gap-2 max-w-md">
                        <button
                          onClick={() => handleQuickAdd(currentSlide)}
                          className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 shadow-md ${
                            addedItemMap[currentSlide.id]
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white text-black hover:bg-zinc-200'
                          }`}
                        >
                          {addedItemMap[currentSlide.id] ? (
                            <>
                              <Check className="w-4 h-4" />
                              Added to Inquiry List!
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              Add to Inquiry List
                            </>
                          )}
                        </button>

                        <button
                          onClick={() => onNavigate('menu')}
                          className="py-2.5 px-4 rounded-xl bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 text-xs font-bold border border-zinc-700 transition-colors"
                        >
                          View Menu
                        </button>
                      </div>

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Prev / Next Chevrons */}
              <button
                onClick={handlePrev}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/70 hover:bg-black text-white border border-zinc-700 backdrop-blur-md transition-all hover:scale-110 focus:outline-none"
                aria-label="Previous Dish"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                onClick={handleNext}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/70 hover:bg-black text-white border border-zinc-700 backdrop-blur-md transition-all hover:scale-110 focus:outline-none"
                aria-label="Next Dish"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Slide Navigation Progress Indicators */}
            <div className="mt-3 px-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {slides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    onClick={() => handleSelectSlide(idx)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      idx === currentIndex
                        ? 'w-6 bg-zinc-900'
                        : 'w-2 bg-zinc-300 hover:bg-zinc-400'
                    }`}
                    aria-label={`Go to slide ${idx + 1}`}
                  />
                ))}
              </div>

              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-semibold">
                {currentIndex + 1} / {slides.length} Showcase
              </span>
            </div>

            {/* Bottom Zebra Accent Line */}
            <ZebraHeaderBorder height="14px" className="rounded-b-lg mt-3" />

          </div>

          {/* Slide Thumbnails Row */}
          <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2">
            {slides.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  onClick={() => handleSelectSlide(idx)}
                  className={`relative rounded-lg overflow-hidden h-12 border transition-all focus:outline-none ${
                    isActive 
                      ? 'border-zinc-900 ring-2 ring-zinc-400 scale-105 z-10 shadow-lg' 
                      : 'border-zinc-200 opacity-70 hover:opacity-100 hover:border-zinc-400'
                  }`}
                  title={slide.name}
                >
                  <img
                    src={slide.image}
                    alt={slide.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {slide.isDiscounted && (
                    <div className="absolute top-0 right-0 bg-black text-white text-[8px] font-black px-1 rounded-bl">
                      %
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Action Buttons Section (Below the Slideshow) */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-2">
          <button
            onClick={() => onNavigate('menu')}
            className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-black text-white font-extrabold text-sm shadow-lg hover:bg-zinc-800 transition-all transform hover:-translate-y-0.5 flex items-center justify-center gap-2"
          >
            <Utensils className="w-4 h-4" />
            Explore Full Menu
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            onClick={() => onNavigate('drinks')}
            className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-white border border-zinc-300 text-zinc-900 font-bold text-sm hover:bg-zinc-100 transition-all flex items-center justify-center gap-2 shadow-xs"
          >
            <Coffee className="w-4 h-4 text-zinc-900" />
            Signature Coffee
          </button>

          <button
            onClick={() => onNavigate('venue')}
            className="w-full sm:w-auto px-5 py-3.5 rounded-xl bg-black text-white font-extrabold text-sm hover:bg-zinc-800 transition-all flex items-center justify-center gap-1.5 shadow-xs"
          >
            Explore Venue
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 4. Location & Hours Snippet */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-zinc-600 border-t border-zinc-200 pt-4">
          <span className="flex items-center gap-1.5 font-medium">
            <MapPin className="w-3.5 h-3.5 text-zinc-900" />
            New Life Church Atrium
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-zinc-700" />
            Mon-Fri 07:00-17:00 | Sat 08:00-16:00
          </span>
        </div>

      </div>
    </section>
  );
};
