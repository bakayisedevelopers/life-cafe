import React, { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Bell,
  Building2,
  Coffee,
  Home,
  UserCircle2,
  Users,
  Armchair,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import { useCallback } from 'react';
import {
  auth,
  checkStaffAccess,
  getStaffAccessRequest,
  listStaffAccessRequests,
  listStaffAccounts,
  listCoffeeDrinks,
  listCafeTables,
  listContactMessages,
  listEventRsvps,
  listFunctionBookings,
  listMenuOrders,
  listMenuItems,
  listServiceCatalogues,
  listStaffMembers,
  seedStarterCatalogues,
  testConnection,
} from './firebase';
import type {
  StaffAccessRequestRecord,
  StaffTab,
  StaffAccountRecord,
  CoffeeDrinkRecord,
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuOrderRecord,
  MenuItemRecord,
  ServiceCatalogueRecord,
  StaffMemberRecord,
  CafeTableRecord,
} from './types';
import { AuthGate } from './components/AuthGate';
import { CateringPage } from './components/CateringPage';
import { DrinksManager } from './components/DrinksManager';
import { HomeDashboard } from './components/HomeDashboard';
import { MenuManager } from './components/MenuManager';
import { NotificationsPage } from './components/NotificationsPage';
import { PeoplePage } from './components/PeoplePage';
import { ProfilePage } from './components/ProfilePage';
import { VenuesPage } from './components/VenuesPage';
import { TablesPage } from './components/TablesPage';

const staffTabs: StaffTab[] = [
  'home', 'menus', 'drinks', 'catering', 'venues', 'tables', 'people', 'profile', 'notifications',
];

const getStaffTabFromPath = (pathname: string): StaffTab => {
  const path = pathname.replace(/\/+$/, '') || '/';
  const segment = path === '/' ? 'home' : path.slice(1);
  const normalizedSegment = segment === 'menu' ? 'menus' : segment === 'venue' ? 'venues' : segment;
  return staffTabs.includes(normalizedSegment as StaffTab) ? (normalizedSegment as StaffTab) : 'home';
};

const staffPathForTab = (tab: StaffTab) => `/${tab}`;

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isStaffAuthorized, setIsStaffAuthorized] = useState(false);
  const [accessRequest, setAccessRequest] = useState<StaffAccessRequestRecord | null>(null);
  const [profileTick, setProfileTick] = useState(0);

  const [activeTab, setActiveTab] = useState<StaffTab>(() => getStaffTabFromPath(window.location.pathname));
  const [loadingData, setLoadingData] = useState(false);

  const navigateToTab = (tab: StaffTab) => {
    if (!staffTabs.includes(tab)) return;
    const nextPath = staffPathForTab(tab);
    if (window.location.pathname !== nextPath) window.history.pushState({}, '', nextPath);
    setActiveTab(tab);
  };

  useEffect(() => {
    const syncTabFromPath = () => setActiveTab(getStaffTabFromPath(window.location.pathname));
    window.addEventListener('popstate', syncTabFromPath);
    return () => window.removeEventListener('popstate', syncTabFromPath);
  }, []);

  const [menuItems, setMenuItems] = useState<MenuItemRecord[]>([]);
  const [drinks, setDrinks] = useState<CoffeeDrinkRecord[]>([]);
  const [services, setServices] = useState<ServiceCatalogueRecord[]>([]);
  const [orders, setOrders] = useState<MenuOrderRecord[]>([]);
  const [bookings, setBookings] = useState<FunctionBookingRecord[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [rsvps, setRsvps] = useState<EventRsvpRecord[]>([]);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccountRecord[]>([]);
  const [staffAccessRequests, setStaffAccessRequests] = useState<StaffAccessRequestRecord[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMemberRecord[]>([]);
  const [tables, setTables] = useState<CafeTableRecord[]>([]);
  const [dataError, setDataError] = useState<string | null>(null);

  const evaluateUser = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setIsStaffAuthorized(false);
      setAccessRequest(null);
      return;
    }
    const allowed = await checkStaffAccess(currentUser);
    setIsStaffAuthorized(allowed);
    if (!allowed && currentUser.emailVerified) {
      const req = await getStaffAccessRequest(currentUser.uid);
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
        setIsStaffAuthorized(false);
      } finally {
        setAuthLoading(false);
      }
    });
    return unsub;
  }, [evaluateUser]);

  const loadAllData = useCallback(async () => {
    if (!isStaffAuthorized) return;
    setLoadingData(true);
    setDataError(null);
    try {
      const [
        menuData,
        drinkData,
        serviceData,
        orderData,
        bookingData,
        messageData,
        rsvpData,
        accountData,
        requestData,
        staffData,
        tableData,
      ] = await Promise.all([
        listMenuItems(),
        listCoffeeDrinks(),
        listServiceCatalogues(),
        listMenuOrders(),
        listFunctionBookings(),
        listContactMessages(),
        listEventRsvps(),
        listStaffAccounts(),
        listStaffAccessRequests(),
        listStaffMembers().catch(() => [] as StaffMemberRecord[]),
        listCafeTables(),
      ]);
      setMenuItems(menuData);
      setDrinks(drinkData);
      setServices(serviceData);
      setOrders(orderData);
      setBookings(bookingData);
      setMessages(messageData);
      setRsvps(rsvpData);
      setStaffAccounts(accountData);
      setStaffAccessRequests(requestData);
      setStaffMembers(staffData);
      setTables(tableData);
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load staff data from Firestore.'
      );
    } finally {
      setLoadingData(false);
    }
  }, [isStaffAuthorized]);

  useEffect(() => {
    if (isStaffAuthorized) {
      loadAllData();
    }
  }, [isStaffAuthorized, loadAllData]);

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

  const handleProfileUpdated = async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      setProfileTick((t) => t + 1);
    }
    await loadAllData();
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

  if (authLoading || !user || !user.emailVerified || !isStaffAuthorized) {
    return (
      <AuthGate
        user={user}
        authLoading={authLoading}
        isStaffAuthorized={isStaffAuthorized}
        accessRequest={accessRequest}
        onRefreshStatus={handleRefreshStatus}
      />
    );
  }

  const pendingRequests = staffAccessRequests.filter((r) => r.status === 'pending');
  const pendingNotificationsCount =
    orders.filter((i) => !['completed', 'cancelled'].includes(i.status)).length +
    bookings.filter((b) => b.status === 'pending').length +
    messages.filter((m) => m.status === 'unread').length +
    pendingRequests.length;

  const staffName =
    (profileTick >= 0 && (user.displayName || user.email?.split('@')[0])) || 'Staff';
  const staffInitial = staffName.charAt(0).toUpperCase();
  const currentStaffRecord = staffAccounts.find((a) => a.id === user.uid);
  const roleLabel = currentStaffRecord?.role === 'owner' ? 'Owner' : 'Staff';

  const bottomNavItems: {
    id: StaffTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    isCenter?: boolean;
  }[] = [
    { id: 'menus', label: 'Menus', icon: Utensils },
    { id: 'drinks', label: 'Drinks', icon: Coffee },
    { id: 'catering', label: 'Catering', icon: UtensilsCrossed },
    { id: 'home', label: 'Home', icon: Home, isCenter: true },
    { id: 'venues', label: 'Venues', icon: Building2 },
    { id: 'tables', label: 'Tables', icon: Armchair },
    { id: 'people', label: 'People', icon: Users },
    { id: 'profile', label: 'Profile', icon: UserCircle2 },
  ];
  const desktopNavItems = [
    ...bottomNavItems,
    { id: 'notifications' as StaffTab, label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="staff-app min-h-screen lg:h-dvh lg:overflow-hidden bg-zinc-50 text-zinc-900 flex flex-col lg:flex-row font-sans">
      <aside className="hidden lg:flex lg:w-64 xl:w-72 shrink-0 flex-col border-r border-zinc-200 bg-white">
        <div className="h-20 shrink-0 border-b border-zinc-200 px-5 flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-black text-white flex items-center justify-center font-serif text-lg font-bold">L</div>
          <div><p className="font-serif text-base font-bold">Life Café</p><p className="text-[11px] text-zinc-500">Staff workspace</p></div>
        </div>
        <nav aria-label="Staff navigation" className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1">
          {desktopNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return <button key={item.id} type="button" onClick={() => navigateToTab(item.id)} aria-current={active ? 'page' : undefined} className={`relative flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left text-sm transition-colors ${active ? 'bg-black text-white font-bold shadow-sm' : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 font-medium'}`}><Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span>{item.id === 'notifications' && pendingNotificationsCount > 0 && <span className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${active ? 'bg-white text-black' : 'bg-red-600 text-white'}`}>{pendingNotificationsCount > 99 ? '99+' : pendingNotificationsCount}</span>}</button>;
          })}
        </nav>
        <div className="shrink-0 border-t border-zinc-200 p-4 flex items-center gap-3">
          <div className="h-10 w-10 shrink-0 rounded-xl bg-zinc-100 text-zinc-900 flex items-center justify-center font-bold">{staffInitial}</div>
          <div className="min-w-0"><p className="truncate text-sm font-semibold">{staffName}</p><p className="truncate text-xs text-zinc-500">{roleLabel}</p></div>
        </div>
      </aside>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col lg:h-dvh">
      {/* Top Row: Signed-in User (Left) + Notifications Icon Only (Right) */}
      <div className="sticky top-0 z-40 w-full bg-zinc-50/95 backdrop-blur-md border-b border-zinc-200">
      <div className="max-w-7xl lg:max-w-none w-full mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-black text-white font-serif text-sm font-bold flex items-center justify-center shrink-0">
            {staffInitial}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-zinc-900 truncate leading-tight">
              {staffName}
            </p>
            <p className="text-[11px] font-mono text-zinc-500 truncate leading-tight">
              {roleLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigateToTab('notifications')}
          aria-label="Open notifications"
          className={`relative min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors shrink-0 ${
            activeTab === 'notifications'
              ? 'bg-black text-white'
              : 'bg-white hover:bg-zinc-100 text-zinc-800 border border-zinc-200'
          }`}
        >
          <Bell className="w-5 h-5" />
          {pendingNotificationsCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white font-mono tabular-nums text-[10px] font-bold flex items-center justify-center">
              {pendingNotificationsCount > 99 ? '99+' : pendingNotificationsCount}
            </span>
          )}
        </button>
      </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 min-h-0 overflow-y-auto max-w-7xl lg:max-w-none w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 lg:pb-8 xl:px-10">
        {dataError && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs">
            <strong>Firestore Sync Notice:</strong> {dataError}
          </div>
        )}

        {activeTab === 'home' && (
          <HomeDashboard
            menuItems={menuItems}
            drinks={drinks}
            services={services}
            staffAccounts={staffAccounts}
            staffMembers={staffMembers}
            staffAccessRequests={staffAccessRequests}
            orders={orders}
            bookings={bookings}
            messages={messages}
            pendingNotificationsCount={pendingNotificationsCount}
            loadingData={loadingData}
            onRefresh={loadAllData}
            onSeedStarter={handleSeedStarter}
            onNavigate={navigateToTab}
          />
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

        {activeTab === 'catering' && (
          <CateringPage
            services={services}
            onRefresh={loadAllData}
            onSeedStarter={handleSeedStarter}
          />
        )}

        {activeTab === 'venues' && (
          <VenuesPage
            services={services}
            onRefresh={loadAllData}
            onSeedStarter={handleSeedStarter}
          />
        )}

        {activeTab === 'tables' && <TablesPage tables={tables} onRefresh={loadAllData} />}

        {activeTab === 'people' && (
          <PeoplePage
            currentUid={user.uid}
            staffAccounts={staffAccounts}
            requests={staffAccessRequests}
            staffMembers={staffMembers}
            orders={orders}
            bookings={bookings}
            messages={messages}
            rsvps={rsvps}
            onRefresh={loadAllData}
          />
        )}

        {activeTab === 'profile' && (
          <ProfilePage
            user={user}
            roleLabel={roleLabel}
            loadingData={loadingData}
            onRefresh={loadAllData}
            onProfileUpdated={handleProfileUpdated}
          />
        )}

        {activeTab === 'notifications' && (
          <NotificationsPage
            orders={orders}
            bookings={bookings}
            messages={messages}
            rsvps={rsvps}
            staffMembers={staffMembers}
            pendingRequests={pendingRequests}
            onRefresh={loadAllData}
            onNavigate={navigateToTab}
          />
        )}
      </main>

      {/* Bottom Menu Navigation Bar */}
      <nav
        aria-label="Staff bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-zinc-200 lg:hidden"
      >
        <div className="max-w-3xl mx-auto px-1 sm:px-4 h-16 grid grid-cols-8 items-center">
          {bottomNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;

            if (item.isCenter) {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className="flex flex-col items-center justify-center min-h-[44px] focus-visible:outline-none group"
                >
                  <span
                    className={`-mt-6 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ring-4 ring-zinc-50 transition-transform duration-150 group-active:scale-95 ${
                      active
                        ? 'bg-black text-white'
                        : 'bg-zinc-900 text-zinc-100 hover:bg-black'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <span
                    className={`text-[10px] mt-1 whitespace-nowrap truncate max-w-full ${
                      active ? 'font-bold text-zinc-950' : 'font-medium text-zinc-500'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] px-0.5 rounded-xl transition-colors ${
                  active
                    ? 'text-zinc-950 font-bold'
                    : 'text-zinc-500 hover:text-zinc-900 font-medium'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'stroke-[2.25]' : ''}`} />
                <span className="text-[10px] whitespace-nowrap truncate max-w-full">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
      </div>
    </div>
  );
}
