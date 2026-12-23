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
  deleteMenuOrder,
  updateMenuOrderChef,
  updateContactMessageStatus,
  updateFunctionBookingStatus,
  updateFunctionBookingWaiter,
  updateMenuOrderStatus,
} from '../firebase';
import type {
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuOrderRecord,
  StaffMemberRecord,
} from '../types';

interface InboxManagerProps {
  orders: MenuOrderRecord[];
  bookings: FunctionBookingRecord[];
  messages: ContactMessageRecord[];
  rsvps: EventRsvpRecord[];
  waiters: StaffMemberRecord[];
  chefs: StaffMemberRecord[];
  onRefresh: () => Promise<void>;
}

export const InboxManager: React.FC<InboxManagerProps> = ({
  orders,
  bookings,
  messages,
  rsvps,
  waiters,
  chefs,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'orders' | 'bookings' | 'messages' | 'rsvps'>(
    'orders'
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
          Review menu orders, catering orders, venue bookings, contact messages, and event RSVPs.
        </p>
      </div>

      <div className="bg-white border border-zinc-200 rounded-2xl p-2 flex flex-wrap gap-1.5">
        {[
          { id: 'orders', label: `Menu Orders (${orders.length})`, icon: ShoppingBag },
          { id: 'bookings', label: `Bookings & Catering (${bookings.length})`, icon: Calendar },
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

      {subTab === 'orders' && (
        <div className="space-y-3">
          {orders.length === 0 ? (
            <EmptyCard label="No menu orders yet." />
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className={`bg-white border rounded-2xl p-5 shadow-2xs space-y-3 ${order.paymentStatus === 'paid' ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-zinc-200'}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-base text-zinc-900">{order.customerName}{order.queueNumber ? <span className="ml-2 rounded-md bg-zinc-900 px-2 py-1 align-middle font-mono text-[11px] text-white">{order.queueNumber}</span> : null}</h3>
                    <p className="text-xs text-zinc-600 font-mono flex items-center gap-1.5 mt-0.5">
                      <Phone className="w-3.5 h-3.5" />
                      {order.phone}
                    </p>
                    {order.email && <p className="text-xs text-zinc-600 mt-1">{order.email}</p>}
                    <p className="mt-1 text-[11px] font-semibold text-zinc-600">
                      {order.paymentStatus === 'paid' ? '✓ Paid online' : order.paymentStatus === 'pending' ? 'Awaiting Paystack payment' : order.paymentStatus === 'refund_pending' ? 'Refund requested' : order.paymentStatus === 'paid_refund_review' ? 'Refund needs review' : 'Payment status unavailable'}
                      {order.source === 'whatsapp' ? ' · WhatsApp guest' : ' · Website guest'}
                      {order.cancellationRequested ? ' · Cancellation requested, refund review needed' : ''}
                      {order.fulfillment ? ` · ${order.fulfillment === 'dine-in' ? 'Dine in' : order.fulfillment === 'delivery' ? 'Delivery' : 'Pickup'}` : ''}
                      {order.deliveryAddress ? ` · ${order.deliveryAddress}` : ''}
                      {order.arrivalDate ? ` · ${order.arrivalDate} at ${order.arrivalTime}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black text-zinc-900">
                      R{order.estimatedTotal}
                    </span>
                    <select
                      value={order.status}
                      disabled={order.status === 'completed' || order.status === 'cancelled'}
                      onChange={async (e) => {
                        await updateMenuOrderStatus(
                          order.id,
                          e.target.value as MenuOrderRecord['status']
                        );
                        await onRefresh();
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-zinc-100 border border-zinc-200 text-xs font-bold capitalize"
                    >
                      <option value="pending">Pending payment</option>
                      <option value="placed">Placed</option>
                      <option value="preparing" disabled={order.paymentStatus !== 'paid'}>Preparing</option>
                      <option value="prepared" disabled={order.paymentStatus !== 'paid'}>Prepared</option>
                      <option value="ready" disabled={order.paymentStatus !== 'paid'}>Ready</option>
                      <option value="served" disabled={order.paymentStatus !== 'paid' || order.fulfillment !== 'dine-in'}>Served</option>
                      <option value="confirmed">Confirmed (legacy)</option>
                      <option value="completed" disabled={order.paymentStatus !== 'paid'}>Completed</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <button
                      onClick={async () => {
                        await deleteMenuOrder(order.id);
                        await onRefresh();
                      }}
                      className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-zinc-600">Kitchen:</span>
                  <select
                    aria-label={`Assign chef for ${order.customerName}`}
                    value={order.assignedChefId || ''}
                    onChange={async (event) => {
                      const chef = chefs.find((member) => member.id === event.target.value);
                      if (!chef) return;
                      await updateMenuOrderChef(order.id, chef.id, chef.name);
                      await onRefresh();
                    }}
                    className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-semibold text-zinc-800"
                  >
                    <option value="" disabled>{chefs.length ? 'Assign chef…' : 'No active chefs'}</option>
                    {chefs.map((chef) => <option key={chef.id} value={chef.id}>{chef.name}</option>)}
                  </select>
                  {order.assignedChefName && <span className="text-zinc-500">Assigned to {order.assignedChefName}</span>}
                </div>

                <div className="bg-zinc-50 border border-zinc-100 rounded-xl p-3 space-y-1">
                  {order.items.map((item, idx) => (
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

                {order.notes && (
                  <p className="text-xs text-zinc-600 italic">Notes: {order.notes}</p>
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
                      {b.email && <span className="flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5" /> {b.email}
                      </span>}
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-zinc-500">{b.source === 'whatsapp' ? 'WhatsApp guest' : 'Website guest'}</span>
                      {b.eventType === 'Table Reservation' && <span className={`text-[10px] font-bold uppercase tracking-wide ${b.assignedWaiterName ? 'text-emerald-700' : 'text-amber-700'}`}>{b.assignedWaiterName ? `Waiter: ${b.assignedWaiterName}` : 'Waiter assignment needed'}</span>}
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3.5 h-3.5" /> {b.phone}
                      </span>
                      <span className="flex items-center gap-1 font-mono font-bold text-zinc-900">
                        <Calendar className="w-3.5 h-3.5" /> {b.eventDate} @ {b.eventTime}
                      </span>
                      {b.eventType === 'Table Reservation' && <select
                        aria-label={`Assign waiter for ${b.name}`}
                        value={b.assignedWaiterId || ''}
                        onChange={async (e) => {
                          const waiter = waiters.find((person) => person.id === e.target.value);
                          if (!waiter) return;
                          await updateFunctionBookingWaiter(b.id, waiter.id, waiter.name);
                          await onRefresh();
                        }}
                        className="rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs font-semibold text-zinc-800"
                      >
                        <option value="" disabled>{waiters.length ? 'Assign waiter…' : 'No active waiters'}</option>
                        {waiters.map((waiter) => <option key={waiter.id} value={waiter.id}>{waiter.name}</option>)}
                      </select>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={b.status}
                      disabled={b.status === 'cancelled'}
                      onChange={async (e) => {
                        await updateFunctionBookingStatus(
                          b.id,
                          e.target.value as FunctionBookingRecord['status'],
                          b.collectionPath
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
                        await deleteFunctionBooking(b.id, b.collectionPath);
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
