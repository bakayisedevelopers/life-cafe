import React from 'react';
import {
  Bell,
  Building2,
  ChevronRight,
  Coffee,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
  Utensils,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  StaffAccessRequestRecord,
  StaffTab,
  StaffAccountRecord,
  CoffeeDrinkRecord,
  ContactMessageRecord,
  FunctionBookingRecord,
  MenuInquiryRecord,
  MenuItemRecord,
  ServiceCatalogueRecord,
  StaffMemberRecord,
} from '../types';

interface HomeDashboardProps {
  menuItems: MenuItemRecord[];
  drinks: CoffeeDrinkRecord[];
  services: ServiceCatalogueRecord[];
  staffAccounts: StaffAccountRecord[];
  staffMembers: StaffMemberRecord[];
  staffAccessRequests: StaffAccessRequestRecord[];
  inquiries: MenuInquiryRecord[];
  bookings: FunctionBookingRecord[];
  messages: ContactMessageRecord[];
  pendingNotificationsCount: number;
  loadingData: boolean;
  onRefresh: () => Promise<void>;
  onSeedStarter: () => Promise<void>;
  onNavigate: (tab: StaffTab) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  menuItems,
  drinks,
  services,
  staffAccounts,
  staffMembers,
  staffAccessRequests,
  inquiries,
  bookings,
  messages,
  pendingNotificationsCount,
  loadingData,
  onRefresh,
  onSeedStarter,
  onNavigate,
}) => {
  const liveMenus = menuItems.filter((item) => item.isAvailable).length;
  const liveDrinks = drinks.filter((drink) => drink.isAvailable).length;
  const signatureDrinks = drinks.filter((drink) => drink.isSignature).length;
  const cateringItems = services.filter(
    (s) => s.serviceType === 'catering' || s.serviceType === 'coffee_bar'
  );
  const activeCatering = cateringItems.filter((c) => c.isActive).length;
  const venueItems = services.filter(
    (s) => s.serviceType === 'venue' || s.serviceType === 'events'
  );
  const activeVenues = venueItems.filter((v) => v.isActive).length;
  const pendingAccess = staffAccessRequests.filter((r) => r.status === 'pending').length;

  const statCards: {
    tab: StaffTab;
    label: string;
    total: number;
    detail: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      tab: 'menus',
      label: 'Menus',
      total: menuItems.length,
      detail: `${liveMenus} live · ${menuItems.length - liveMenus} hidden`,
      icon: Utensils,
    },
    {
      tab: 'drinks',
      label: 'Drinks',
      total: drinks.length,
      detail: `${liveDrinks} live · ${signatureDrinks} signature`,
      icon: Coffee,
    },
    {
      tab: 'catering',
      label: 'Catering',
      total: cateringItems.length,
      detail: `${activeCatering} active packages`,
      icon: UtensilsCrossed,
    },
    {
      tab: 'venues',
      label: 'Venues',
      total: venueItems.length,
      detail: `${activeVenues} active spaces`,
      icon: Building2,
    },
    {
      tab: 'people',
      label: 'People',
      total: staffAccounts.length + staffMembers.length,
      detail:
        pendingAccess > 0
          ? `${pendingAccess} pending approval`
          : `${staffAccounts.length} portal · ${staffMembers.length} roster`,
      icon: Users,
    },
    {
      tab: 'notifications',
      label: 'Notifications',
      total: pendingNotificationsCount,
      detail:
        pendingNotificationsCount > 0
          ? 'Pending orders & requests'
          : 'All caught up',
      icon: Bell,
    },
  ];

  const recentFeed: {
    id: string;
    kind: string;
    title: string;
    subtitle: string;
    status: string;
    targetTab: StaffTab;
  }[] = [
    ...staffAccessRequests
      .filter((r) => r.status === 'pending')
      .slice(0, 2)
      .map((r) => ({
        id: `req-${r.id}`,
        kind: 'Access Request',
        title: r.displayName || r.email,
        subtitle: r.email,
        status: 'Pending approval',
        targetTab: 'people' as StaffTab,
      })),
    ...inquiries.slice(0, 3).map((inq) => ({
      id: `inq-${inq.id}`,
      kind: 'Pre-Order',
      title: inq.customerName,
      subtitle: `${inq.items.length} item${inq.items.length === 1 ? '' : 's'} · R${inq.estimatedTotal}`,
      status: inq.status,
      targetTab: 'notifications' as StaffTab,
    })),
    ...bookings.slice(0, 2).map((b) => ({
      id: `bk-${b.id}`,
      kind: 'Booking',
      title: b.name,
      subtitle: `${b.eventType} · ${b.guests} guests · ${b.eventDate}`,
      status: b.status,
      targetTab: 'notifications' as StaffTab,
    })),
    ...messages.slice(0, 2).map((m) => ({
      id: `msg-${m.id}`,
      kind: 'Message',
      title: m.name,
      subtitle: m.subject,
      status: m.status,
      targetTab: 'notifications' as StaffTab,
    })),
  ].slice(0, 6);

  const isCatalogEmpty =
    menuItems.length === 0 && drinks.length === 0 && services.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">Overview</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Life Café Staff Studio
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5">
            Live catalogue totals and recent customer activity from Firestore.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isCatalogEmpty && (
            <button
              type="button"
              onClick={() => onSeedStarter()}
              disabled={loadingData}
              className="px-4 py-2 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-bold flex items-center gap-2 min-h-[44px] transition-colors disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>Seed Starter Data</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onRefresh()}
            disabled={loadingData}
            className="px-4 py-2 rounded-xl bg-white border border-zinc-200 hover:border-zinc-400 text-xs font-bold text-zinc-800 flex items-center gap-2 min-h-[44px] transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
            <span>{loadingData ? 'Syncing...' : 'Sync Totals'}</span>
          </button>
        </div>
      </div>

      {/* Catalogue & Operations Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.tab}
              type="button"
              onClick={() => onNavigate(card.tab)}
              className="text-left bg-white border border-zinc-200 hover:border-zinc-900 rounded-2xl p-4 sm:p-5 transition-colors flex flex-col justify-between gap-4 min-h-[124px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-zinc-600">{card.label}</span>
                <div className="w-8 h-8 rounded-xl bg-zinc-100 text-zinc-800 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div>
                  <span className="font-mono tabular-nums text-3xl font-bold text-zinc-900 block leading-none">
                    {card.total}
                  </span>
                  <span className="text-[11px] text-zinc-500 mt-1.5 block">
                    {card.detail}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Live Recent Activity */}
      <div className="bg-white border border-zinc-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg font-bold text-zinc-900">
              Recent Activity
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Latest inquiries, bookings, messages, and access requests.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notifications')}
            className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1 whitespace-nowrap shrink-0 min-h-[36px]"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentFeed.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <ShieldCheck className="w-8 h-8 text-zinc-300 mx-auto" />
            <p className="text-xs font-semibold text-zinc-700">No recent activity yet</p>
            <p className="text-[11px] text-zinc-500">
              New customer orders, bookings, and staff requests will show up here automatically.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-zinc-100">
            {recentFeed.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onNavigate(entry.targetTab)}
                className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-zinc-500">
                    {entry.kind} · <span className="capitalize">{entry.status}</span>
                  </p>
                  <p className="text-sm font-bold text-zinc-900 truncate mt-0.5">
                    {entry.title}
                  </p>
                  <p className="text-xs text-zinc-600 truncate">{entry.subtitle}</p>
                </div>
                <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
