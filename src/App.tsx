import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, signInAnonymously, type User } from 'firebase/auth';
import { auth, testConnection } from './firebase';
import { Navbar } from './components/Navbar';
import { ReelHome } from './components/ReelHome';
import { MenuExplorer } from './components/MenuExplorer';
import { DrinksSection } from './components/DrinksSection';
import { AboutSection } from './components/AboutSection';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { OrderDrawer } from './components/OrderDrawer';
import { PaymentResult } from './components/PaymentResult';
import { TableReservationModal } from './components/TableReservationModal';
import { CafeAccountPanel } from './components/CafeAccountPanel';
import { MenuItem, CoffeeDrink, OrderBasketItem } from './types';

export default function App() {
  if (window.location.pathname === '/payment-result') return <PaymentResult />;
  const [activeTab, setActiveTab] = useState<string>('home');
  const [basket, setBasket] = useState<OrderBasketItem[]>(() => {
    try {
      const saved = sessionStorage.getItem('lifeCafeBasket');
      return saved ? JSON.parse(saved) as OrderBasketItem[] : [];
    } catch { return []; }
  });
  const [isBasketOpen, setIsBasketOpen] = useState<boolean>(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [customerUser, setCustomerUser] = useState<User | null>(null);

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCustomerUser(user);
      if (!user) {
        try { await signInAnonymously(auth); }
        catch (error) { console.warn('Browser guest sign-in is unavailable:', error); }
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem('lifeCafeBasket', JSON.stringify(basket)); } catch { /* Browser storage may be unavailable. */ }
  }, [basket]);

  // Add menu item, drink, or reel item to the order basket
  const handleAddToBasket = (
    item: MenuItem | CoffeeDrink | { id: string; name: string; price: number; catalog?: 'menuItems' | 'coffeeDrinks' },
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
          basketKey: `${('catalog' in item && item.catalog) || ('caffeineLevel' in item ? 'coffeeDrinks' : 'menuItems')}:${item.id}:${option || ''}`,
          name: item.name,
          price: item.price,
          quantity,
          catalog: ('catalog' in item && item.catalog) || ('caffeineLevel' in item ? 'coffeeDrinks' : 'menuItems'),
          specialNotes: option,
        },
      ];
    });
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setBasket((prev) => {
      return prev
        .map((item) => {
          if ((item.basketKey || item.id) === id) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as OrderBasketItem[];
    });
  };

  const handleRemoveItem = (id: string) => {
    setBasket((prev) => prev.filter((item) => (item.basketKey || item.id) !== id));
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
            onOpenBooking={() => setIsBookingOpen(true)}
            onOpenAccount={() => setIsAccountOpen(true)}
          />
        </main>
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            basketCount={totalBasketCount}
            onOpenBasket={() => setIsBasketOpen(true)}
            onOpenBooking={() => setIsBookingOpen(true)}
            onOpenAccount={() => setIsAccountOpen(true)}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <main className="flex-1">
              {activeTab === 'menu' && (
                <MenuExplorer onAddToBasket={handleAddToBasket} />
              )}

              {activeTab === 'drinks' && (
                <DrinksSection onAddToBasket={handleAddToBasket} />
              )}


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

      <OrderDrawer
        isOpen={isBasketOpen}
        onClose={() => setIsBasketOpen(false)}
        basket={basket}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearBasket={handleClearBasket}
      />
      {isBookingOpen && <TableReservationModal onClose={() => setIsBookingOpen(false)} />}
      {isAccountOpen && <CafeAccountPanel user={customerUser} onClose={() => setIsAccountOpen(false)} />}
    </div>
  );
}
