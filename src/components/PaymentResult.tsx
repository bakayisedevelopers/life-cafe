import React, { useEffect, useState } from 'react';
import { CheckCircle2, LoaderCircle, XCircle } from 'lucide-react';
import { verifyCafePayment } from '../firebase';

export const PaymentResult: React.FC = () => {
  const [state, setState] = useState<'checking' | 'paid' | 'unpaid' | 'error'>('checking');
  const [queueNumber, setQueueNumber] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get('reference') || params.get('trxref') || '';
    if (!reference) { setState('unpaid'); return; }
    verifyCafePayment(reference)
      .then((result) => {
        if (result.paid) {
          sessionStorage.removeItem('lifeCafeBasket');
          setQueueNumber(result.queueNumber || '');
        }
        setState(result.paid ? 'paid' : 'unpaid');
      })
      .catch(() => setState('error'));
  }, []);

  const copy = {
    checking: ['Checking your payment', 'Please wait while Paystack confirms your transaction.'],
    paid: ['Payment confirmed', 'Your order is with Life Café. We’ll confirm the collection or arrival details shortly.'],
    unpaid: ['Payment not completed', 'No successful payment was found. You can return to the menu and try again.'],
    error: ['Could not verify payment', 'Please contact Life Café with your Paystack reference so we can check your order.'],
  }[state];

  return <main className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 text-zinc-900">
    <section className="w-full max-w-md rounded-3xl bg-white border border-zinc-200 shadow-xl p-8 text-center">
      {state === 'checking' ? <LoaderCircle className="w-12 h-12 animate-spin mx-auto text-zinc-700" /> : state === 'paid' ? <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600" /> : <XCircle className="w-12 h-12 mx-auto text-amber-600" />}
      <h1 className="mt-5 text-2xl font-bold">{copy[0]}</h1>
      <p className="mt-2 text-sm leading-relaxed text-zinc-600">{copy[1]}</p>
      {state === 'paid' && queueNumber && <p className="mt-4 rounded-xl bg-zinc-100 px-4 py-3 font-mono text-sm font-bold">Order number: {queueNumber}</p>}
      {state !== 'checking' && <button onClick={() => { window.location.href = '/'; }} className="mt-6 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-bold text-white">Back to Life Café</button>}
      {(state === 'unpaid' || state === 'error') && <p className="mt-4 break-all text-[11px] text-zinc-500">Reference: {new URLSearchParams(window.location.search).get('reference') || new URLSearchParams(window.location.search).get('trxref') || 'not provided'}</p>}
    </section>
  </main>;
};
