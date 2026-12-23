import React, { useEffect, useState } from 'react';
import { isSignInWithEmailLink, onAuthStateChanged, signInAnonymously, signInWithEmailLink, type User } from 'firebase/auth';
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
import { claimCafeGuestOrderHistory } from './firebase';

const customerTabs = ['home', 'menu', 'drinks', 'venue', 'catering', 'about', 'contact', 'profile'] as const;
type CustomerTab = (typeof customerTabs)[number];

const getCustomerTabFromPath = (pathname: string): CustomerTab => {
  const normalizedPath = pathname.replace(/\/+$/, '') || '/';
  const segment = normalizedPath === '/' ? 'home' : normalizedPath.slice(1);
  return customerTabs.includes(segment as CustomerTab) ? (segment as CustomerTab) : 'home';
};

const customerPathForTab = (tab: string) => `/${tab}`;

export default function App() {
  if (window.location.pathname === '/payment-result') return <PaymentResult />;
  const [activeTab, setActiveTab] = useState<string>(() => {
    const tab = getCustomerTabFromPath(window.location.pathname);
    return tab === 'profile' ? 'home' : tab;
  });
  const [basket, setBasket] = useState<OrderBasketItem[]>(() => {
    try {
      const saved = sessionStorage.getItem('lifeCafeBasket');
      return saved ? JSON.parse(saved) as OrderBasketItem[] : [];
    } catch { return []; }
  });
  const [isBasketOpen, setIsBasketOpen] = useState<boolean>(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(() => getCustomerTabFromPath(window.location.pathname) === 'profile');
  const [customerUser, setCustomerUser] = useState<User | null>(null);

  const navigateToTab = (tab: string) => {
    if (customerTabs.includes(tab as CustomerTab)) {
      const nextPath = customerPathForTab(tab);
      if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath);
      if (tab === 'profile') {
        setIsAccountOpen(true);
      } else {
        setIsAccountOpen(false);
        setActiveTab(tab);
      }
    }
  };

  useEffect(() => {
    const syncTabFromPath = () => {
      const tab = getCustomerTabFromPath(window.location.pathname);
      setIsAccountOpen(tab === 'profile');
      if (tab !== 'profile') setActiveTab(tab);
    };
    window.addEventListener('popstate', syncTabFromPath);
    return () => window.removeEventListener('popstate', syncTabFromPath);
  }, []);

  useEffect(() => {
    if (!auth || !isSignInWithEmailLink(auth, window.location.href)) return;
    let active = true;
    const finishEmailLinkSignIn = async () => {
      const params = new URLSearchParams(window.location.search);
      const continueUrl = params.get('continueUrl');
      let claimToken = params.get('guestClaim') || '';
      if (continueUrl) {
        try { claimToken ||= new URL(continueUrl).searchParams.get('guestClaim') || ''; } catch { /* Ignore malformed optional state. */ }
      }
      const email = localStorage.getItem('lifeCafeEmailLink') || window.prompt('Confirm the email address that received this Life Café sign-in link:') || '';
      if (!email) return;
      try {
        await signInWithEmailLink(auth, email.trim(), window.location.href);
        if (claimToken) await claimCafeGuestOrderHistory(claimToken);
        localStorage.removeItem('lifeCafeEmailLink');
        if (active) {
          window.history.replaceState({}, '', '/profile');
          setActiveTab('home');
          setIsAccountOpen(true);
        }
      } catch (error) {
        console.error('Email account link could not be completed:', error);
      }
    };
    void finishEmailLinkSignIn();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    if (!auth) return;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      setCustomerUser(user);
      if (!user && !isSignInWithEmailLink(auth, window.location.href)) {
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
            onNavigate={navigateToTab}
            onAddToBasket={handleAddToBasket}
            basketCount={totalBasketCount}
            onOpenBasket={() => setIsBasketOpen(true)}
            onOpenBooking={() => setIsBookingOpen(true)}
            onOpenAccount={() => navigateToTab('profile')}
          />
        </main>
      ) : (
        <>
          <Navbar
            activeTab={activeTab}
            setActiveTab={navigateToTab}
            basketCount={totalBasketCount}
            onOpenBasket={() => setIsBasketOpen(true)}
            onOpenBooking={() => setIsBookingOpen(true)}
            onOpenAccount={() => navigateToTab('profile')}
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
                  onNavigate={navigateToTab}
                  onAddToBasket={handleAddToBasket}
                />
              )}

              {activeTab === 'contact' && <ContactSection />}
            </main>

            <Footer onNavigate={navigateToTab} />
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
      {isAccountOpen && <CafeAccountPanel user={customerUser} onClose={() => navigateToTab('home')} />}
    </div>
  );
}
