import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { QuickHighlights } from './components/QuickHighlights';
import { MenuExplorer } from './components/MenuExplorer';
import { DrinksSection } from './components/DrinksSection';
import { FunctionsAndCatering } from './components/FunctionsAndCatering';
import { EventsSection } from './components/EventsSection';
import { GallerySection } from './components/GallerySection';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { InquiryDrawer } from './components/InquiryDrawer';
import { ZebraHeaderBorder } from './components/ZebraBorder';
import { MenuItem, CoffeeDrink, InquiryBasketItem } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [basket, setBasket] = useState<InquiryBasketItem[]>([]);
  const [isBasketOpen, setIsBasketOpen] = useState<boolean>(false);

  // Add menu item or drink to inquiry basket
  const handleAddToBasket = (item: MenuItem | CoffeeDrink, quantity: number = 1, option?: string) => {
    setBasket(prev => {
      const existingIndex = prev.findIndex(i => i.id === item.id && i.specialNotes === option);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += quantity;
        return updated;
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          price: item.price,
          quantity,
          specialNotes: option
        }
      ];
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setBasket(prev => {
      return prev.map(item => {
        if (item.id === id) {
          const newQty = item.quantity + delta;
          return newQty > 0 ? { ...item, quantity: newQty } : null;
        }
        return item;
      }).filter(Boolean) as InquiryBasketItem[];
    });
  };

  const handleRemoveItem = (id: string) => {
    setBasket(prev => prev.filter(item => item.id !== id));
  };

  const handleClearBasket = () => {
    setBasket([]);
  };

  const totalBasketCount = basket.reduce((acc, item) => acc + item.quantity, 0);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col font-sans selection:bg-zinc-900 selection:text-white overflow-x-hidden">
      
      {/* Sidebar / Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        basketCount={totalBasketCount}
        onOpenBasket={() => setIsBasketOpen(true)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Main Content Area based on Active Tab */}
        <main className="flex-1">
          {activeTab === 'home' && (
            <>
              <HeroSection onNavigate={setActiveTab} onAddToBasket={handleAddToBasket} />
              <QuickHighlights onNavigate={setActiveTab} />
              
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
                        setActiveTab('menu');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-6 py-3 rounded-xl bg-black text-white font-extrabold text-sm shadow-lg hover:bg-zinc-800 transition-all transform hover:-translate-y-0.5"
                    >
                      View All Food Items
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab('drinks');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="px-6 py-3 rounded-xl bg-zinc-100 border border-zinc-300 text-zinc-900 font-bold text-sm hover:bg-zinc-200 transition-all"
                    >
                      View Coffee & Drinks
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'menu' && (
            <MenuExplorer onAddToBasket={handleAddToBasket} />
          )}

          {activeTab === 'drinks' && (
            <DrinksSection onAddToBasket={handleAddToBasket} />
          )}

          {activeTab === 'catering' && (
            <FunctionsAndCatering />
          )}

          {activeTab === 'events' && (
            <EventsSection />
          )}

          {activeTab === 'gallery' && (
            <GallerySection />
          )}

          {activeTab === 'about' && (
            <AboutSection />
          )}

          {activeTab === 'contact' && (
            <ContactSection />
          )}
        </main>

        {/* Footer */}
        <Footer onNavigate={setActiveTab} />
      </div>

      {/* Slide-over Inquiry Drawer */}
      <InquiryDrawer
        isOpen={isBasketOpen}
        onClose={() => setIsBasketOpen(false)}
        basket={basket}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBasket={handleClearBasket}
      />

    </div>
  );
}
