import React, { useState } from 'react';
import { sendSignInLinkToEmail } from 'firebase/auth';
import { ShoppingBag, X, Trash2, Plus, Minus, Send, CheckCircle2, Coffee } from 'lucide-react';
import { OrderBasketItem } from '../types';
import { ZebraHeaderBorder } from './ZebraBorder';
import { auth, beginCafeGuestOrderClaim, startCafeOrderCheckout } from '../firebase';

interface OrderDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  basket: OrderBasketItem[];
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearBasket: () => void;
}

export const OrderDrawer: React.FC<OrderDrawerProps> = ({
  isOpen,
  onClose,
  basket,
  onUpdateQuantity,
  onRemoveItem,
  onClearBasket
}) => {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachToAccount, setAttachToAccount] = useState(false);
  const [contactInfo, setContactInfo] = useState({ name: '', email: '', phone: '', notes: '', date: '', time: '09:00', fulfillment: 'pickup' as 'pickup' | 'dine-in' | 'delivery', guests: 1, deliveryAddress: '' });

  if (!isOpen) return null;

  const totalPrice = basket.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const checkout = await startCafeOrderCheckout({
        customerName: contactInfo.name,
        email: contactInfo.email,
        phone: contactInfo.phone,
        notes: contactInfo.notes,
        items: basket,
        fulfillment: contactInfo.fulfillment,
        deliveryAddress: contactInfo.deliveryAddress,
        arrivalDate: contactInfo.date,
        arrivalTime: contactInfo.time,
        guests: contactInfo.guests,
      });
      if (attachToAccount && auth?.currentUser?.isAnonymous) {
        try {
          const { claimToken } = await beginCafeGuestOrderClaim();
          localStorage.setItem('lifeCafeEmailLink', contactInfo.email.trim().toLowerCase());
          const claimUrl = new URL('/profile', window.location.origin);
          claimUrl.searchParams.set('guestClaim', claimToken);
          await sendSignInLinkToEmail(auth, contactInfo.email.trim(), {
            url: claimUrl.toString(),
            handleCodeInApp: true,
          });
        } catch (linkError) {
          console.warn('Account link email could not be sent; continuing checkout as a guest.', linkError);
          window.alert('We could not send the account link. Your order will continue as a guest order in this browser.');
        }
      }
      window.location.assign(checkout.authorizationUrl);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not place your order right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-xs animate-fadeIn">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-zinc-200 shadow-2xl flex flex-col justify-between text-zinc-900">
          
          {/* Drawer Top Zebra Accent */}
          <div>
            <ZebraHeaderBorder height="12px" />
            <div className="p-4 border-b border-zinc-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-black text-white">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-zinc-900">Your Cart</h2>
                  <p className="text-xs text-zinc-500 font-sans">{basket.length} item(s) selected</p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-zinc-100 text-zinc-600 hover:text-black hover:bg-zinc-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Drawer Body Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {submitted ? (
              <div className="py-12 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h3 className="text-lg font-bold text-zinc-900">Order Received!</h3>
                <p className="text-xs text-zinc-600 font-sans">
                  Payment received for <strong className="text-zinc-900">{contactInfo.name}</strong>. Life Café will confirm your order shortly.
                </p>
                <button
                  onClick={() => {
                    setSubmitted(false);
                    onClearBasket();
                    onClose();
                  }}
                  className="mt-4 px-4 py-2 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800"
                >
                  Done
                </button>
              </div>
            ) : basket.length === 0 ? (
              <div className="py-16 text-center space-y-3 text-zinc-500">
                <Coffee className="w-12 h-12 mx-auto text-zinc-400" />
                <p className="text-sm font-bold text-zinc-800">Your cart is empty</p>
                <p className="text-xs text-zinc-500 max-w-xs mx-auto font-sans">
                  Browse our menu and add your favourite meals and drinks to your cart.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {basket.map((item) => (
                  <div
                    key={item.basketKey || item.id}
                    className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex-1">
                      <h4 className="text-xs font-bold text-zinc-900">{item.name}</h4>
                      {item.specialNotes && (
                        <span className="text-[10px] text-zinc-500 font-mono block">
                          Note: {item.specialNotes}
                        </span>
                      )}
                      <span className="text-xs text-zinc-900 font-extrabold mt-0.5 block">
                        R{item.price * item.quantity}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center rounded-lg bg-white border border-zinc-200 p-1">
                        <button
                          onClick={() => onUpdateQuantity(item.basketKey || item.id, -1)}
                          className="p-1 hover:text-black text-zinc-600"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 text-xs font-bold text-zinc-900">{item.quantity}</span>
                        <button
                          onClick={() => onUpdateQuantity(item.basketKey || item.id, 1)}
                          className="p-1 hover:text-black text-zinc-600"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <button
                        onClick={() => onRemoveItem(item.basketKey || item.id)}
                        className="p-1.5 text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 space-y-2">
                  <div className="flex justify-between text-xs text-zinc-600 font-sans">
                    <span>Estimated Total</span>
                    <span className="text-base font-extrabold text-zinc-900">R{totalPrice}</span>
                  </div>
                </div>

                <form onSubmit={handleSubmit} className="pt-2 space-y-3">
                  <h4 className="text-xs font-black text-zinc-900 uppercase font-mono">Your Contact Info</h4>
                  <input
                    type="text"
                    required
                    placeholder="Your Name *"
                    value={contactInfo.name}
                    onChange={e => setContactInfo({ ...contactInfo, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs focus:outline-none focus:border-zinc-900"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone / WhatsApp Number *"
                    value={contactInfo.phone}
                    onChange={e => setContactInfo({ ...contactInfo, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs focus:outline-none focus:border-zinc-900"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email for your Paystack receipt *"
                    value={contactInfo.email}
                    onChange={e => setContactInfo({ ...contactInfo, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs focus:outline-none focus:border-zinc-900"
                  />
                  {auth?.currentUser?.isAnonymous && <label className="flex items-start gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-[11px] leading-relaxed text-zinc-700">
                    <input type="checkbox" checked={attachToAccount} onChange={(event) => setAttachToAccount(event.target.checked)} className="mt-0.5 accent-zinc-900" />
                    <span>Attach this order to the account for this email. We’ll send a secure email link so you can connect it without entering your password here.</span>
                  </label>}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-[11px] text-zinc-600">Order for
                      <select value={contactInfo.fulfillment} onChange={e => setContactInfo({ ...contactInfo, fulfillment: e.target.value as 'pickup' | 'dine-in' | 'delivery' })} className="mt-1 w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs">
                        <option value="pickup">Pickup</option><option value="dine-in">Dine in</option><option value="delivery">Delivery</option>
                      </select>
                    </label>
                    <label className="text-[11px] text-zinc-600">Guests
                      <input type="number" min="1" max="20" required value={contactInfo.guests} onChange={e => setContactInfo({ ...contactInfo, guests: Math.max(1, Number(e.target.value)) })} className="mt-1 w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs" />
                    </label>
                    <label className="text-[11px] text-zinc-600">Visit date *
                      <input type="date" required min={new Date().toISOString().slice(0, 10)} value={contactInfo.date} onChange={e => setContactInfo({ ...contactInfo, date: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs" />
                    </label>
                    <label className="text-[11px] text-zinc-600">Arrival time *
                      <input type="time" required value={contactInfo.time} onChange={e => setContactInfo({ ...contactInfo, time: e.target.value })} className="mt-1 w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs" />
                    </label>
                  </div>
                  {contactInfo.fulfillment === 'delivery' && <input required value={contactInfo.deliveryAddress} onChange={(e) => setContactInfo({ ...contactInfo, deliveryAddress: e.target.value })} placeholder="Delivery address * (delivery fee confirmed separately)" className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs" />}
                  <textarea
                    rows={2}
                    placeholder="Special requests, arrival time, or coffee milk choices..."
                    value={contactInfo.notes}
                    onChange={e => setContactInfo({ ...contactInfo, notes: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-zinc-900 text-xs focus:outline-none focus:border-zinc-900"
                  />

                  {errorMsg && (
                    <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 disabled:opacity-60 flex items-center justify-center gap-2 shadow-md"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Opening secure checkout...' : `Continue to Paystack (R${totalPrice})`}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Drawer Bottom Zebra Accent */}
          <div>
            <ZebraHeaderBorder height="12px" />
          </div>

        </div>
      </div>
    </div>
  );
};
