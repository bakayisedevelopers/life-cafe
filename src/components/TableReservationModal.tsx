import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, X } from 'lucide-react';
import { createCafeTableReservation } from '../firebase';

export const TableReservationModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [form, setForm] = useState({ name: '', email: '', phone: '', date: '', time: '09:30', guests: 2, notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [assignedWaiter, setAssignedWaiter] = useState('');
  const [error, setError] = useState('');
  const set = (key: keyof typeof form, value: string | number) => setForm((old) => ({ ...old, [key]: value }));

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setSubmitting(true); setError('');
    try { const result = await createCafeTableReservation(form); setAssignedWaiter(result.assignedWaiterName); setDone(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not submit the reservation. Please try again.'); }
    finally { setSubmitting(false); }
  }

  return <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center" onClick={onClose}>
    <section className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
        <div className="flex items-center gap-3"><span className="rounded-xl bg-zinc-900 p-2 text-white"><CalendarDays className="h-5 w-5" /></span><div><h2 className="text-lg font-bold">Reserve a Table</h2><p className="text-xs text-zinc-500">Guest checkout, no account needed</p></div></div>
        <button aria-label="Close reservation" onClick={onClose} className="rounded-lg bg-zinc-100 p-2"><X className="h-4 w-4" /></button>
      </div>
      {done ? <div className="py-10 text-center"><CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /><h3 className="mt-4 text-xl font-bold">Request received</h3><p className="mx-auto mt-2 max-w-sm text-sm text-zinc-600">We’ll confirm table availability by phone or email. {assignedWaiter ? `Your waiter will be ${assignedWaiter}.` : 'Our team will assign a waiter shortly.'} If you’d like to pay for meals in advance, add them to your cart and choose your visit time at checkout.</p><button onClick={onClose} className="mt-6 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-bold text-white">Done</button></div> : <form onSubmit={submit} className="space-y-3 pt-5">
        <input required maxLength={120} placeholder="Full name *" value={form.name} onChange={(e) => set('name', e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><input required type="tel" minLength={5} placeholder="Phone / WhatsApp *" value={form.phone} onChange={(e) => set('phone', e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm" /><input type="email" placeholder="Email (optional)" value={form.email} onChange={(e) => set('email', e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm" /></div>
        <div className="grid grid-cols-2 gap-3"><label className="text-xs font-semibold text-zinc-600">Visit date *<input required type="date" min={new Date().toISOString().slice(0, 10)} value={form.date} onChange={(e) => set('date', e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm text-zinc-900" /></label><label className="text-xs font-semibold text-zinc-600">Arrival time *<input required type="time" value={form.time} onChange={(e) => set('time', e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm text-zinc-900" /></label></div>
        <label className="block text-xs font-semibold text-zinc-600">Guests<input required type="number" min={1} max={60} value={form.guests} onChange={(e) => set('guests', Number(e.target.value))} className="mt-1 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm text-zinc-900" /></label>
        <textarea rows={3} maxLength={1000} placeholder="Seating or accessibility requests (optional)" value={form.notes} onChange={(e) => set('notes', e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-sm" />
        {error && <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={submitting} className="w-full rounded-xl bg-zinc-900 px-5 py-3.5 text-sm font-bold text-white disabled:opacity-60">{submitting ? 'Sending reservation…' : 'Request table reservation'}</button>
      </form>}
    </section>
  </div>;
};
