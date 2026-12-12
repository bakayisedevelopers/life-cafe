import React, { useState, useEffect } from 'react';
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
import { fetchLiveCoffeeDrinks, fetchLiveMenuItems } from '../firebase';
import { BRAND_PROFILE } from '../data/cafeData';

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

interface HeroSectionProps {
  onNavigate: (tab: string) => void;
  onAddToBasket?: (item: { id: string; name: string; price: number }, quantity?: number, option?: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, onAddToBasket }) => {
  const [slides, setSlides] = useState<HeroDishSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [addedItemMap, setAddedItemMap] = useState<{ [key: string]: boolean }>({});

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([fetchLiveMenuItems(), fetchLiveCoffeeDrinks()])
      .then(([menus, drinks]) => {
        if (!active) return;
        const dishSlides: { slide: HeroDishSlide; score: number }[] = menus
          .filter((m) => Boolean(m.image))
          .map((m) => ({
            score: (m.isSignature ? 20 : 0) + (m.isPopular ? 10 : 0),
            slide: {
              id: m.id,
              name: m.name,
              categoryTag: m.category.replace(/_/g, ' ').toUpperCase(),
              isDiscounted: false,
              price: m.price,
              badgeText: m.isSignature ? 'House Signature' : m.isPopular ? 'Best Seller' : 'Menu Favorite',
              description: m.description,
              image: m.image || '',
              type: 'top',
            },
          }));

        const drinkSlides: { slide: HeroDishSlide; score: number }[] = drinks
          .filter((d) => Boolean(d.image))
          .map((d) => ({
            score: d.isSignature ? 25 : 5,
            slide: {
              id: d.id,
              name: d.name,
              categoryTag: d.isSignature ? 'SIGNATURE DRINK' : 'SPECIALTY COFFEE',
              isDiscounted: false,
              price: d.price,
              badgeText: d.isSignature ? '#1 Drink Favorite' : 'Barista Pick',
              description: d.description,
              image: d.image || '',
              type: 'top',
            },
          }));

        const topSlides = [...dishSlides, ...drinkSlides]
          .sort((a, b) => b.score - a.score)
          .slice(0, 7)
          .map((entry) => entry.slide);

        setSlides(topSlides);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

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
            <div className="relative h-80 sm:h-[440px] rounded-xl overflow-hidden bg-zinc-900 flex items-center justify-center">
              {loading && slides.length === 0 ? (
                <p className="text-xs font-mono text-zinc-400">Loading featured café showcase...</p>
              ) : !currentSlide ? (
                <p className="text-xs font-mono text-zinc-400">No showcase items published yet</p>
              ) : null}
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
                              Added to Cart!
                            </>
                          ) : (
                            <>
                              <Plus className="w-4 h-4" />
                              Add to Cart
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
              {slides.length > 1 && (
                <>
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
                </>
              )}
            </div>

            {/* Slide Navigation Progress Indicators */}
            {slides.length > 0 && (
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
            )}

            {/* Bottom Zebra Accent Line */}
            <ZebraHeaderBorder height="14px" className="rounded-b-lg mt-3" />

          </div>

          {/* Slide Thumbnails Row */}
          {slides.length > 0 && (
            <div className="mt-3 flex items-center gap-1.5 sm:gap-2">
              {slides.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    onClick={() => handleSelectSlide(idx)}
                    className={`relative flex-1 min-w-0 rounded-lg overflow-hidden h-12 border transition-all focus:outline-none ${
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
          )}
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
            {BRAND_PROFILE.location}
          </span>
          <span>•</span>
          <span className="flex items-center gap-1.5 font-medium">
            <Clock className="w-3.5 h-3.5 text-zinc-700" />
            Mon–Fri 08:00–15:30 | Sat Closed | Sun during services
          </span>
        </div>

      </div>
    </section>
  );
};
