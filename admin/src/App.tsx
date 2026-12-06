import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Briefcase,
  Coffee,
  ExternalLink,
  Inbox,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import {
  auth,
  checkAdminAccess,
  getAdminRequest,
  listAdminRequests,
  listAdmins,
  listCoffeeDrinks,
  listContactMessages,
  listEventRsvps,
  listFunctionBookings,
  listMenuInquiries,
  listMenuItems,
  listServiceCatalogues,
  seedStarterCatalogues,
  signOutAdmin,
  testConnection,
} from './firebase';
import type {
  AdminAccessRequestRecord,
  AdminUserRecord,
  CoffeeDrinkRecord,
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuInquiryRecord,
  MenuItemRecord,
  ServiceCatalogueRecord,
} from './types';
import { AuthGate } from './components/AuthGate';
import { MenuManager } from './components/MenuManager';
import { DrinksManager } from './components/DrinksManager';
import { ServicesManager } from './components/ServicesManager';
import { InboxManager } from './components/InboxManager';
import { TeamAccessManager } from './components/TeamAccessManager';
import { LifeCafeLogo } from './components/Logo';
import { ZebraHeaderBorder } from './components/ZebraBorder';

type AdminTab = 'menus' | 'drinks' | 'services' | 'inbox' | 'team';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [accessRequest, setAccessRequest] = useState<AdminAccessRequestRecord | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('menus');
  const [loadingData, setLoadingData] = useState(false);

  const [menuItems, setMenuItems] = useState<MenuItemRecord[]>([]);
  const [drinks, setDrinks] = useState<CoffeeDrinkRecord[]>([]);
  const [services, setServices] = useState<ServiceCatalogueRecord[]>([]);
  const [inquiries, setInquiries] = useState<MenuInquiryRecord[]>([]);
  const [bookings, setBookings] = useState<FunctionBookingRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [rsvps, setRsvps] = useState<EventRsvpRecord[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [adminRequests, setAdminRequests] = useState<AdminAccessRequestRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const evaluateUser = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setIsAdmin(false);
      setAccessRequest(null);
      return;
    }
    const allowed = await checkAdminAccess(currentUser);
    setIsAdmin(allowed);
    if (!allowed && currentUser.emailVerified) {
      const req = await getAdminRequest(currentUser.uid);
      setAccessRequest(req);
    } else {
      setAccessRequest(null);
    }
  }, []);

  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      try {
        await evaluateUser(nextUser);
      } catch (err) {
        console.error('Auth evaluation failed:', err);
        setIsAdmin(false);
      } finally {
        setAuthLoading(false);
      }
    });
    return unsub;
  }, [evaluateUser]);

  const loadAllData = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [
        menuData,
        drinkData,
        serviceData,
        inquiryData,
        bookingData,
        messageData,
        rsvpData,
        adminData,
        requestData,
      ] = await Promise.all([
        listMenuItems(),
        listCoffeeDrinks(),
        listServiceCatalogues(),
        listMenuInquiries(),
        listFunctionBookings(),
        listContactMessages(),
        listEventRsvps(),
        listAdmins(),
        listAdminRequests(),
      ]);
      setMenuItems(menuData);
      setDrinks(drinkData);
      setServices(serviceData);
      setInquiries(inquiryData);
      setBookings(bookingData);
      setMessages(messageData);
      setRsvps(rsvpData);
      setAdmins(adminData);
      setAdminRequests(requestData);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load admin data from Firestore.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) {
      loadAllData();
    }
  }, [isAdmin, loadAllData]);

  const handleRefreshStatus = async () => {
    if (!auth.currentUser) return;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
    }
    const refreshed = auth.currentUser;
    setUser(refreshed);
    await evaluateUser(refreshed);
  };

  const handleSeedStarter = async () => {
    setLoadingData(true);
    try {
      await seedStarterCatalogues();
      await loadAllData();
    } finally {
      setLoadingData(false);
    }
  };

  if (authLoading || !user || !user.emailVerified || !isAdmin) {
    return (
      <AuthGate
        user={user}
        authLoading={authLoading}
        isAdmin={isAdmin}
        accessRequest={accessRequest}
        onRefreshStatus={handleRefreshStatus}
      />
    );
  }

  const pendingInboxCount =
    inquiries.filter((i) => i.status === 'pending').length +
    bookings.filter((b) => b.status === 'pending').length +
    messages.filter((m) => m.status === 'unread').length;

  const pendingRequestCount = adminRequests.filter((r) => r.status === 'pending').length;

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'menus', label: 'Food Menus', icon: Utensils, badge: menuItems.length },
    { id: 'drinks', label: 'Signature Drinks', icon: Coffee, badge: drinks.length },
    { id: 'services', label: 'Services Catalogue', icon: Briefcase, badge: services.length },
    { id: 'inbox', label: 'Orders & Bookings', icon: Inbox, badge: pendingInboxCount },
    { id: 'team', label: 'Team Access', icon: ShieldCheck, badge: pendingRequestCount },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 flex flex-col font-sans">
      <ZebraHeaderBorder height="10px" />

      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LifeCafeLogo size="sm" />
            <div className="border-l border-zinc-200 pl-3">
              <span className="font-serif font-bold text-base text-zinc-900 block leading-none">
                Life Café Admin
              </span>
              <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-wider">
                Project: life-cafe-life
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="https://life-cafe-life.web.app"
              target="_blank"
              rel="noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-xs font-bold text-zinc-800 border border-zinc-200"
            >
              <span>View Main Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              onClick={loadAllData}
              disabled={loadingData}
              className="p-2 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 border border-zinc-200"
              aria-label="Refresh Firestore data"
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            </button>

            <div className="hidden md:block text-right">
              <p className="text-xs font-bold text-zinc-900 leading-tight">
                {user.displayName || 'Admin'}
              </p>
              <p className="text-[10px] font-mono text-zinc-500">{user.email}</p>
            </div>

            <button
              onClick={() => signOutAdmin()}
              className="px-3 py-1.5 rounded-lg bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-zinc-100 flex items-center gap-1 overflow-x-auto no-scrollbar py-2">
          {navItems.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 transition-colors ${
                  active
                    ? 'bg-black text-white shadow-2xs'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full font-mono text-[10px] font-bold ${
                      active ? 'bg-white text-black' : 'bg-zinc-200 text-zinc-800'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {dataError && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <strong>Firestore Sync Notice:</strong> {dataError}
          </div>
        )}

        {activeTab === 'menus' && (
          <MenuManager
            items={menuItems}
            onRefresh={loadAllData}
            onSeedStarter={handleSeedStarter}
          />
        )}

        {activeTab === 'drinks' && (
          <DrinksManager drinks={drinks} onRefresh={loadAllData} />
        )}

        {activeTab === 'services' && (
          <ServicesManager
            services={services}
            onRefresh={loadAllData}
            onSeedStarter={handleSeedStarter}
          />
        )}

        {activeTab === 'inbox' && (
          <InboxManager
            inquiries={inquiries}
            bookings={bookings}
            messages={messages}
            rsvps={rsvps}
            onRefresh={loadAllData}
          />
        )}

        {activeTab === 'team' && (
          <TeamAccessManager
            currentUid={user.uid}
            admins={admins}
            requests={adminRequests}
            onRefresh={loadAllData}
          />
        )}
      </main>
    </div>
  );
}
