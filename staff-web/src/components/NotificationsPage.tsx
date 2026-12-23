import React from 'react';
import { Bell, ShieldCheck } from 'lucide-react';
import { InboxManager } from './InboxManager';
import type {
  StaffAccessRequestRecord,
  StaffTab,
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuOrderRecord,
  StaffMemberRecord,
} from '../types';

interface NotificationsPageProps {
  orders: MenuOrderRecord[];
  bookings: FunctionBookingRecord[];
  messages: ContactMessageRecord[];
  rsvps: EventRsvpRecord[];
  pendingRequests: StaffAccessRequestRecord[];
  staffMembers: StaffMemberRecord[];
  onRefresh: () => Promise<void>;
  onNavigate: (tab: StaffTab) => void;
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  orders,
  bookings,
  messages,
  rsvps,
  pendingRequests,
  staffMembers,
  onRefresh,
  onNavigate,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">Alerts & Activity</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900 flex items-center gap-2">
            <Bell className="w-6 h-6" />
            <span>Notifications</span>
          </h1>
        </div>
      </div>

      {pendingRequests.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-950">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              <strong>{pendingRequests.length}</strong> pending staff access{' '}
              {pendingRequests.length === 1 ? 'request' : 'requests'} awaiting review.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('people')}
            className="px-3.5 py-2 rounded-xl bg-black text-white text-xs font-bold hover:bg-zinc-800"
          >
            Review in People
          </button>
        </div>
      )}

      <InboxManager
        orders={orders}
        bookings={bookings}
        messages={messages}
        rsvps={rsvps}
        waiters={staffMembers.filter((member) => member.role === 'waiter' && member.isActive)}
        chefs={staffMembers.filter((member) => member.role === 'chef' && member.isActive)}
        onRefresh={onRefresh}
      />
    </div>
  );
};
