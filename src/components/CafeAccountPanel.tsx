import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  linkWithCredential,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { X, UserRound, ShoppingBag, CalendarDays, Link2, LoaderCircle, LogOut } from 'lucide-react';
import { auth, beginCafeGuestOrderClaim, claimCafeGuestOrderHistory, completeCafeWhatsAppAccountLink, getCafeAccountActivity, retryCafeOrderPayment, updateCafeCustomerProfile, type CafeAccountActivity } from '../firebase';

interface CafeAccountPanelProps { user: User | null; onClose: () => void; }
const CLAIM_TOKEN_KEY = 'lifeCafeGuestHistoryClaim';

export const CafeAccountPanel: React.FC<CafeAccountPanelProps> = ({ user: appUser, onClose }) => {
  const [user, setUser] = useState<User | null>(appUser);
  const [mode, setMode] = useState<'create' | 'signin'>('create');
  const [name, setName] = useState(appUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState(appUser?.email || '');
  const [password, setPassword] = useState('');
  const [whatsAppPhone, setWhatsAppPhone] = useState('');
  const [linkCode, setLinkCode] = useState('');
  const [activity, setActivity] = useState<CafeAccountActivity | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, setUser);
  }, []);

  async function refreshActivity() {
    if (!user) return;
    try { setActivity(await getCafeAccountActivity()); }
    catch { setActivity(null); }
  }

  useEffect(() => { void refreshActivity(); }, [user?.uid]);

  useEffect(() => {
    const token = sessionStorage.getItem(CLAIM_TOKEN_KEY);
    if (!token || !user || user.isAnonymous) return;
    setBusy(true);
    claimCafeGuestOrderHistory(token)
      .then(({ claimedCount }) => { sessionStorage.removeItem(CLAIM_TOKEN_KEY); setNotice(`Guest history added to your account (${claimedCount} records).`); void refreshActivity(); })
      .catch((err: unknown) => { setError(err instanceof Error ? err.message : 'Could not transfer guest history.'); })
      .finally(() => setBusy(false));
  }, [user?.uid]);

  async function submitAccount(event: React.FormEvent) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      if (!auth) throw new Error('Customer accounts are unavailable right now.');
      const normalizedEmail = email.trim().toLowerCase();
      if (mode === 'signin') {
        const guest = auth.currentUser?.isAnonymous ? auth.currentUser : null;
        let claimToken = '';
        if (guest) {
          try { claimToken = (await beginCafeGuestOrderClaim()).claimToken; }
          catch { /* No guest records to claim or callable not deployed yet. */ }
        }
        const credential = await signInWithEmailAndPassword(auth, normalizedEmail, password);
        if (claimToken) {
          sessionStorage.setItem(CLAIM_TOKEN_KEY, claimToken);
          const result = await claimCafeGuestOrderHistory(claimToken);
          sessionStorage.removeItem(CLAIM_TOKEN_KEY);
          setNotice(`Signed in. ${result.claimedCount} guest records added to your account.`);
        } else setNotice('You are signed in.');
        setUser(credential.user);
      } else {
        const current = auth.currentUser;
        let accountUser: User;
        if (current?.isAnonymous) {
          const credential = EmailAuthProvider.credential(normalizedEmail, password);
          try {
            accountUser = (await linkWithCredential(current, credential)).user;
          } catch (err) {
            const code = (err as { code?: string }).code;
            if (code !== 'auth/email-already-in-use' && code !== 'auth/credential-already-in-use') throw err;
            const claimToken = (await beginCafeGuestOrderClaim()).claimToken;
            sessionStorage.setItem(CLAIM_TOKEN_KEY, claimToken);
            accountUser = (await signInWithEmailAndPassword(auth, normalizedEmail, password)).user;
            const result = await claimCafeGuestOrderHistory(claimToken);
            sessionStorage.removeItem(CLAIM_TOKEN_KEY);
            setNotice(`Account connected. ${result.claimedCount} guest records added.`);
          }
        } else {
          accountUser = (await createUserWithEmailAndPassword(auth, normalizedEmail, password)).user;
        }
        if (!accountUser.emailVerified) await sendEmailVerification(accountUser).catch(() => {});
        setUser(accountUser);
        if (!notice) setNotice('Account created. Check your email to verify your address.');
      }
      setPassword('');
      if (name.trim()) await updateCafeCustomerProfile({ name: name.trim(), phone: phone.trim() });
      await refreshActivity();
    } catch (err) {
      const code = (err as { code?: string }).code;
      setError(code === 'auth/invalid-credential' ? 'Email or password is incorrect.' : err instanceof Error ? err.message : 'Could not complete that account action.');
    } finally { setBusy(false); }
  }

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try { await updateCafeCustomerProfile({ name: name.trim(), phone: phone.trim() }); setNotice('Your details are saved.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not save your details.'); }
    finally { setBusy(false); }
  }

  async function linkWhatsApp(event: React.FormEvent) {
    event.preventDefault(); setError(''); setNotice(''); setBusy(true);
    try {
      const result = await completeCafeWhatsAppAccountLink({ phone: whatsAppPhone.trim(), code: linkCode.trim() });
      setNotice(`WhatsApp linked. ${result.historyCount} WhatsApp orders and bookings connected.`);
      setLinkCode(''); await refreshActivity();
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not link WhatsApp.'); }
    finally { setBusy(false); }
  }

  async function resetPassword() {
    try { if (!auth || !email.trim()) throw new Error('Enter your email address first.'); await sendPasswordResetEmail(auth, email.trim()); setNotice('Password reset instructions sent.'); setError(''); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not send password reset email.'); }
  }

  async function payOrder(orderId: string) {
    setError(''); setBusy(true);
    try { const payment = await retryCafeOrderPayment(orderId); window.location.assign(payment.authorizationUrl); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not reopen secure payment.'); setBusy(false); }
  }

  const isGuest = !user || user.isAnonymous;
  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="account-title" className="w-full sm:max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl text-zinc-900">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-5 py-4 backdrop-blur">
          <div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-zinc-900 text-white"><UserRound className="h-5 w-5" /></span><div><h2 id="account-title" className="font-serif text-xl">Your Life Café</h2><p className="text-xs text-zinc-500">{isGuest ? 'Browser guest · no account required' : user?.email || 'Customer account'}</p></div></div>
          <button onClick={onClose} aria-label="Close account" className="rounded-xl p-2 hover:bg-zinc-100"><X className="h-5 w-5" /></button>
        </header>
        <div className="space-y-5 p-5">
          {notice && <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
          {error && <p role="alert" className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
          {isGuest ? <>
            <div className="rounded-2xl bg-amber-50 p-4 text-sm leading-relaxed text-amber-950">You can order and book as a guest in this browser. Your guest cart and history stay attached to this browser session. Create an account to access them across devices, or sign in to an existing account.</div>
            <div className="flex rounded-xl bg-zinc-100 p-1"><button onClick={() => setMode('create')} className={`flex-1 rounded-lg py-2 text-sm font-bold ${mode === 'create' ? 'bg-white shadow-sm' : 'text-zinc-500'}`}>Create account</button><button onClick={() => setMode('signin')} className={`flex-1 rounded-lg py-2 text-sm font-bold ${mode === 'signin' ? 'bg-white shadow-sm' : 'text-zinc-500'}`}>Sign in</button></div>
            <form onSubmit={submitAccount} className="space-y-3">
              {mode === 'create' && <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" autoComplete="name" className="w-full rounded-xl border border-zinc-300 px-3 py-3 text-sm" />}
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" autoComplete="email" className="w-full rounded-xl border border-zinc-300 px-3 py-3 text-sm" />
              <input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (at least 6 characters)" autoComplete={mode === 'create' ? 'new-password' : 'current-password'} className="w-full rounded-xl border border-zinc-300 px-3 py-3 text-sm" />
              <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-3 font-bold text-white disabled:opacity-60">{busy && <LoaderCircle className="h-4 w-4 animate-spin" />}{mode === 'create' ? 'Create account and keep my history' : 'Sign in and connect history'}</button>
              {mode === 'signin' && <button type="button" onClick={() => void resetPassword()} className="w-full py-2 text-sm font-semibold text-zinc-600 underline">Forgot password?</button>}
            </form>
            <button onClick={onClose} className="w-full rounded-xl border border-zinc-300 py-3 text-sm font-bold">Continue as guest</button>
            <div className="space-y-3 border-t border-zinc-200 pt-4">
              <h3 className="font-serif text-lg">Guest history in this browser</h3>
              {!activity ? <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-500">Loading your browser guest history…</p> : !activity.orders.length && !activity.bookings.length ? <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-500">Orders and bookings made in this browser will appear here. You can use them without creating an account.</p> : <>
                {activity.orders.map((order) => <article key={order.id} className="rounded-xl border border-zinc-200 p-3"><div className="flex justify-between gap-3"><strong className="text-sm">{order.items.map((item) => `${item.name} ×${item.quantity}`).join(', ')}</strong><span className="shrink-0 text-sm font-bold">R{order.estimatedTotal.toFixed(2)}</span></div><p className="mt-1 text-xs text-zinc-500">{order.arrivalDate} at {order.arrivalTime} · {order.status} · payment {order.paymentStatus}</p>{order.paymentStatus !== 'paid' && !['cancelled', 'completed'].includes(order.status.toLowerCase()) && <button disabled={busy} onClick={() => void payOrder(order.id)} className="mt-2 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-zinc-950 disabled:opacity-50">Pay securely with Paystack</button>}</article>)}
                {activity.bookings.map((booking) => <article key={`${booking.collection}-${booking.id}`} className="rounded-xl border border-zinc-200 p-3"><div className="flex justify-between gap-3"><strong className="text-sm">{booking.eventType}</strong><span className="text-xs font-bold">{booking.status}</span></div><p className="mt-1 text-xs text-zinc-500">{booking.eventDate} {booking.eventTime} · {booking.guests} guests{booking.assignedWaiterName ? ` · ${booking.assignedWaiterName}` : ''}</p></article>)}
              </>}
            </div>
          </> : <>
            <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-zinc-600">Name<input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-normal text-zinc-900" /></label>
              <label className="text-xs font-semibold text-zinc-600">WhatsApp or phone<input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+27…" className="mt-1 w-full rounded-xl border border-zinc-300 px-3 py-2.5 text-sm font-normal text-zinc-900" /></label>
              <button disabled={busy} className="rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-bold text-white sm:col-span-2">Save details</button>
            </form>
            <form onSubmit={linkWhatsApp} className="space-y-3 rounded-2xl border border-zinc-200 p-4">
              <div className="flex items-center gap-2 font-bold"><Link2 className="h-4 w-4" /> Link WhatsApp activity</div>
              <p className="text-xs leading-relaxed text-zinc-600">In WhatsApp, send <strong>link account</strong> to Life Café. Enter the six-digit code here within 10 minutes to connect WhatsApp orders and bookings.</p>
              <div className="grid grid-cols-[1fr_110px] gap-2"><input required value={whatsAppPhone} onChange={(e) => setWhatsAppPhone(e.target.value)} placeholder="WhatsApp number" className="min-w-0 rounded-xl border border-zinc-300 px-3 py-2.5 text-sm" /><input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={linkCode} onChange={(e) => setLinkCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="6-digit code" className="min-w-0 rounded-xl border border-zinc-300 px-3 py-2.5 text-center text-sm" /></div>
              <button disabled={busy || linkCode.length !== 6} className="w-full rounded-xl border border-zinc-300 py-2.5 text-sm font-bold disabled:opacity-50">Connect WhatsApp</button>
            </form>
            <div className="space-y-3">
              <h3 className="flex items-center gap-2 font-serif text-lg"><ShoppingBag className="h-4 w-4" /> Orders and payments</h3>
              {!activity?.orders.length ? <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-500">No web orders yet.</p> : activity.orders.map((order) => <article key={order.id} className="rounded-xl border border-zinc-200 p-3"><div className="flex justify-between gap-3"><strong className="text-sm">{order.items.map((item) => `${item.name} ×${item.quantity}`).join(', ')}</strong><span className="shrink-0 text-sm font-bold">R{order.estimatedTotal.toFixed(2)}</span></div><p className="mt-1 text-xs text-zinc-500">{order.queueNumber && <strong className="mr-1 font-mono text-zinc-800">{order.queueNumber} ·</strong>}{order.arrivalDate} at {order.arrivalTime} · {order.fulfillment} · {order.status} · payment {order.paymentStatus}{order.assignedChefName ? ` · Chef ${order.assignedChefName}` : ''}</p>{order.paymentStatus !== 'paid' && !['cancelled', 'completed'].includes(order.status.toLowerCase()) && <button disabled={busy} onClick={() => void payOrder(order.id)} className="mt-2 rounded-lg bg-amber-400 px-3 py-2 text-xs font-extrabold text-zinc-950 disabled:opacity-50">Pay securely with Paystack</button>}</article>)}
              <h3 className="flex items-center gap-2 pt-2 font-serif text-lg"><CalendarDays className="h-4 w-4" /> Bookings</h3>
              {!activity?.bookings.length ? <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-500">No bookings yet.</p> : activity.bookings.map((booking) => <article key={`${booking.collection}-${booking.id}`} className="rounded-xl border border-zinc-200 p-3"><div className="flex justify-between gap-3"><strong className="text-sm">{booking.eventType}</strong><span className="text-xs font-bold">{booking.status}</span></div><p className="mt-1 text-xs text-zinc-500">{booking.eventDate} {booking.eventTime} · {booking.guests} guests{booking.assignedWaiterName ? ` · ${booking.assignedWaiterName}` : ''}</p></article>)}
            </div>
            <button onClick={() => void signOut(auth!)} className="flex w-full items-center justify-center gap-2 rounded-xl border border-zinc-300 py-3 text-sm font-bold"><LogOut className="h-4 w-4" /> Sign out</button>
          </>}
          {busy && <div className="sr-only" aria-live="polite">Working…</div>}
        </div>
      </section>
    </div>
  );
};
