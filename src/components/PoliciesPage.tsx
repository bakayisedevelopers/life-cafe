import React from 'react';

const policies = [
  {
    title: 'Orders and payment',
    body: 'Online orders are confirmed after secure Paystack payment is completed. Please check your basket and pickup, dine-in, or delivery details before paying. Prices and availability may change until checkout is complete.',
  },
  {
    title: 'Reservations and bookings',
    body: 'Dine-in table allocation depends on the guest count and availability for the selected time. Venue and catering requests are subject to confirmation by the Life Café team.',
  },
  {
    title: 'Cancellations and refunds',
    body: 'Please contact Life Café as soon as possible if you need to change or cancel a paid order or booking. Refunds are reviewed against the order or booking status and the payment provider’s processing rules.',
  },
  {
    title: 'Allergens and dietary needs',
    body: 'Please tell the team about allergies or dietary requirements before ordering. We will confirm ingredient and preparation information with you; our kitchen handles a range of ingredients.',
  },
  {
    title: 'Privacy',
    body: 'We use the details you provide to process orders, bookings, payments, and customer account activity. Contact details remain available for you to confirm with Life Café.',
  },
];

export const PoliciesPage: React.FC = () => (
  <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
    <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">Life Café</p>
    <h1 className="mt-2 font-serif text-4xl font-bold text-zinc-950">Policies</h1>
    <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-600">How orders, payments, bookings, and customer information are handled.</p>
    <div className="mt-8 divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white px-5 sm:px-7">
      {policies.map((policy) => (
        <section key={policy.title} className="py-5">
          <h2 className="text-base font-bold text-zinc-900">{policy.title}</h2>
          <p className="mt-2 text-sm leading-6 text-zinc-600">{policy.body}</p>
        </section>
      ))}
    </div>
  </section>
);
