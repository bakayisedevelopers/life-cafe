import React, { useEffect, useState } from 'react';
import { testConnection } from './firebase';
import { Navbar } from './components/Navbar';
import { ReelHome } from './components/ReelHome';
import { MenuExplorer } from './components/MenuExplorer';
import { DrinksSection } from './components/DrinksSection';
import { GallerySection } from './components/GallerySection';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { InquiryDrawer } from './components/InquiryDrawer';
import { MenuItem, CoffeeDrink, InquiryBasketItem } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('home');
  const [basket, setBasket] = useState<InquiryBasketItem[]>([]);
  const [isBasketOpen, setIsBasketOpen] = useState<boolean>(false);

  useEffect(() => {
    testConnection();
  }, []);

  // Add menu item, drink, or reel item to inquiry basket
  const handleAddToBasket = (
    item: MenuItem | CoffeeDrink | { id: string; name: string; price: number },
    quantity: number = 1,
    option?: string
  ) => {
    setBasket((prev) => {
      const existingIndex = prev.findIndex(
        (i) => i.id === item.id && i.specialNotes === option
      );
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
          specialNotes: option,
        },
      ];
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setBasket((prev) => {
      return prev
        .map((item) => {
          if (item.id === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as InquiryBasketItem[];
    });
  };

  const handleRemoveItem = (id: string) => {
    setBasket((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearBasket = () => {
    setBasket([]);
  };

  const totalBasketCount = basket.reduce((acc, item) => acc + item.quantity, 0);
  const isReelTab =
    activeTab === 'home' || activeTab === 'venue' || activeTab === 'catering';

  return (
    <div
      className={`${
        isReelTab
          ? 'h-[100dvh] overflow-hidden bg-zinc-950 text-white'
          : 'min-h-screen bg-zinc-50 text-zinc-900 overflow-x-hidden'
      } flex flex-col font-sans selection:bg-zinc-900 selection:text-white`}
    >
      {isReelTab ? (
        <main className="flex-1 min-h-0">
          <ReelHome
            mode={activeTab as 'home' | 'venue' | 'catering'}
            onNavigate={setActiveTab}
            onAddToBasket={handleAddToBasket}
            basketCount={totalBasketCount}
            onOpenBasket={() => setIsBasketOpen(true)}
          />
        </main>
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            basketCount={totalBasketCount}
            onOpenBasket={() => setIsBasketOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1">
              {activeTab === 'menu' && (
                <MenuExplorer onAddToBasket={handleAddToBasket} />
              )}

              {activeTab === 'drinks' && (
                <DrinksSection onAddToBasket={handleAddToBasket} />
              )}

              {activeTab === 'gallery' && <GallerySection />}

              {activeTab === 'about' && (
                <AboutSection
                  onNavigate={setActiveTab}
                  onAddToBasket={handleAddToBasket}
                />
              )}

              {activeTab === 'contact' && <ContactSection />}
            </main>

            <Footer onNavigate={setActiveTab} />
          </div>
        </>
      )}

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
