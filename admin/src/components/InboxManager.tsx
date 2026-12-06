import React, { useState } from 'react';
import {
  Calendar,
  Mail,
  MessageSquare,
  Phone,
  ShoppingBag,
  Trash2,
  Users,
} from 'lucide-react';
import {
  deleteContactMessage,
  deleteEventRsvp,
  deleteFunctionBooking,
  deleteMenuInquiry,
  updateContactMessageStatus,
  updateFunctionBookingStatus,
  updateMenuInquiryStatus,
} from '../firebase';
import type {
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuInquiryRecord,
} from '../types';

interface InboxManagerProps {
  inquiries: MenuInquiryRecord[];
  bookings: FunctionBookingRecord[];
  messages: ContactMessageRecord[];
  rsvps: EventRsvpRecord[];
  onRefresh: () => Promise<void>;
}

export const InboxManager: React.FC<InboxManagerProps> = ({
  inquiries,
  bookings,
  messages,
  rsvps,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'inquiries' | 'bookings' | 'messages' | 'rsvps'>(
    'inquiries'
  );

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          Customer Activity
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
          Orders, Bookings & Messages
        </h2>
        <p className="text-xs text-zinc-600 mt-0.5 font-sans">
          Review live customer pre-orders, function reservations, contact messages, and event RSVPs.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-2 flex flex-wrap gap-1.5">
        {[
          { id: 'inquiries', label: `Pre-Orders (${inquiries.length})`, icon: ShoppingBag },
          { id: 'bookings', label: `Function Bookings (${bookings.length})`, icon: Calendar },
          { id: 'messages', label: `Messages (${messages.length})`, icon: MessageSquare },
          { id: 'rsvps', label: `Event RSVPs (${rsvps.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setSubTab(tab.id as typeof subTab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                active ? 'bg-black text-white' : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'inquiries' && (
        <div className="space-y-3">
          {inquiries.length === 0 ? (
            <EmptyCard label="No menu pre-order inquiries yet." />
          ) : (
            inquiries.map((inq) => (
              <div
                key={inq.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-zinc-900">{inq.customerName}</h3>
                    <p className="text-xs text-zinc-600 font-mono flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5" />
                      {inq.phone}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-zinc-900">
                      R{inq.estimatedTotal}
                    </span>
                    <select
                      value={inq.status}
                      disabled={inq.status === 'completed' || inq.status === 'cancelled'}
                      onChange={async (e) => {
                        await updateMenuInquiryStatus(
                          inq.id,
                          e.target.value as MenuInquiryRecord['status']
                        );
                        await onRefresh();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-bold capitalize"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="completed">completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button
                      onClick={async () => {
                        await deleteMenuInquiry(inq.id);
                        await onRefresh();
                      }}
                      className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-3 space-y-1">
                  {inq.items.map((item, idx) => (
                    <div
                      key={`${item.id}-${idx}`}
                      className="flex items-center justify-between text-xs text-zinc-700"
                    >
                      <span>
                        <strong>{item.quantity}×</strong> {item.name}
                        {item.specialNotes ? ` (${item.specialNotes})` : ''}
                      </span>
                      <span className="font-mono font-bold">R{item.price * item.quantity}</span>
                    </div>
                  ))}
                </div>

                {inq.notes && (
                  <p className="text-xs text-zinc-600 italic">Notes: {inq.notes}</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'bookings' && (
        <div className="space-y-3">
          {bookings.length === 0 ? (
            <EmptyCard label="No function or catering booking requests yet." />
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-2xs space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase font-bold text-zinc-500">
                      {b.eventType} · {b.guests} Guests
                    </span>
                    <h3 className="font-bold text-base text-zinc-900">{b.name}</h3>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600 mt-1">
                      <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {b.email}
                      </span>
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5" /> {b.phone}
                      </span>
                      <span className="flex items-center gap-1 font-mono font-bold text-zinc-900">
                        <Calendar className="w-3.5 h-3.5" /> {b.eventDate} @ {b.eventTime}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={b.status}
                      disabled={b.status === 'cancelled'}
                      onChange={async (e) => {
                        await updateFunctionBookingStatus(
                          b.id,
                          e.target.value as FunctionBookingRecord['status']
                        );
                        await onRefresh();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-bold capitalize"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button
                      onClick={async () => {
                        await deleteFunctionBooking(b.id);
                        await onRefresh();
                      }}
                      className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {b.selectedPlatters.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {b.selectedPlatters.map((p) => (
                      <span
                        key={p}
                        className="px-2.5 py-1 rounded-lg bg-zinc-100 border border-zinc-200 text-[11px] font-semibold text-zinc-800"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                )}

                {b.notes && <p className="text-xs text-zinc-600">{b.notes}</p>}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'messages' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <EmptyCard label="No contact messages yet." />
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="bg-white border border-zinc-200 rounded-2xl p-5 shadow-2xs space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-mono uppercase font-bold text-zinc-500">
                      {m.subject}
                    </span>
                    <h3 className="font-bold text-base text-zinc-900">
                      {m.name} <span className="font-normal text-xs text-zinc-500">({m.email})</span>
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        await updateContactMessageStatus(
                          m.id,
                          e.target.value as ContactMessageRecord['status']
                        );
                        await onRefresh();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-bold capitalize"
                    >
                      <option value="unread">unread</option>
                      <option value="read">read</option>
                      <option value="replied">replied</option>
                    </select>
                    <button
                      onClick={async () => {
                        await deleteContactMessage(m.id);
                        await onRefresh();
                      }}
                      className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-zinc-700 leading-relaxed whitespace-pre-wrap">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'rsvps' && (
        <div className="space-y-3">
          {rsvps.length === 0 ? (
            <EmptyCard label="No community event RSVPs yet." />
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 overflow-hidden">
              {rsvps.map((r) => (
                <div key={r.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900">{r.attendeeName}</h4>
                    <p className="text-xs text-zinc-600">
                      {r.eventTitle} · <span className="font-mono">{r.eventDate} {r.eventTime}</span>
                    </p>
                  </div>
                  <button
                    onClick={async () => {
                      await deleteEventRsvp(r.id);
                      await onRefresh();
                    }}
                    className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EmptyCard: React.FC<{ label: string }> = ({ label }) => (
  <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-xs text-zinc-500">
    {label}
  </div>
);
