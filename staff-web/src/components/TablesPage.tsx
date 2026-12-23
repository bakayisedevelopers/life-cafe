import React, { useState } from 'react';
import { Armchair, Check, CircleAlert, Plus, Trash2 } from 'lucide-react';
import type { CafeTableRecord } from '../types';
import { createCafeTable, deleteCafeTable, setCafeTableStatus } from '../firebase';

export const TablesPage: React.FC<{ tables: CafeTableRecord[]; onRefresh: () => Promise<void> }> = ({ tables, onRefresh }) => {
  const [name, setName] = useState('');
  const [capacity, setCapacity] = useState('2');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await action(); await onRefresh(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not update tables.'); }
    finally { setBusy(false); }
  };

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(async () => {
      await createCafeTable({ name, capacity: Number(capacity) });
      setName('');
      setCapacity('2');
    });
  };

  const openCount = tables.filter((table) => table.isActive && table.status === 'open').length;
  const occupiedCount = tables.filter((table) => table.isActive && table.status === 'occupied').length;

  return (
    <section className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-zinc-500">Floor management</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">Tables</h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600">Add tables with guest capacity and keep their current occupancy up to date. Dine-in checkout uses active open tables that fit the party and time.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-xs font-semibold text-emerald-800">Open tables</p><p className="mt-1 text-2xl font-bold text-emerald-950">{openCount}</p></div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-semibold text-amber-800">Occupied tables</p><p className="mt-1 text-2xl font-bold text-amber-950">{occupiedCount}</p></div>
      </div>
      <form onSubmit={handleCreate} className="grid gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-[1fr_140px_auto] sm:items-end">
        <label className="text-xs font-bold text-zinc-700">Table name or number<input required maxLength={60} value={name} onChange={(event) => setName(event.target.value)} placeholder="Table 1" className="mt-1.5 min-h-11 w-full rounded-xl border border-zinc-300 px-3 text-sm font-normal text-zinc-900 outline-none focus:border-zinc-900" /></label>
        <label className="text-xs font-bold text-zinc-700">Seats<input required min="1" max="60" type="number" value={capacity} onChange={(event) => setCapacity(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-xl border border-zinc-300 px-3 text-sm font-normal text-zinc-900 outline-none focus:border-zinc-900" /></label>
        <button disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-zinc-900 px-4 text-sm font-bold text-white disabled:opacity-50"><Plus className="h-4 w-4" /> Add table</button>
      </form>
      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {tables.map((table) => {
          const occupied = table.status === 'occupied';
          return <article key={table.id} className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-100"><Armchair className="h-5 w-5 text-zinc-800" /></div><div><h2 className="font-bold text-zinc-950">{table.name}</h2><p className="text-xs text-zinc-500">Seats {table.capacity}</p></div></div>
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${occupied ? 'bg-amber-100 text-amber-900' : 'bg-emerald-100 text-emerald-900'}`}>{occupied ? 'Occupied' : 'Open'}</span>
            </div>
            <div className="mt-4 flex gap-2">
              <button disabled={busy} onClick={() => void run(() => setCafeTableStatus(table.id, occupied ? 'open' : 'occupied'))} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-zinc-300 text-xs font-bold text-zinc-800 disabled:opacity-50">{occupied ? <Check className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />}{occupied ? 'Mark open' : 'Mark occupied'}</button>
              <button disabled={busy} aria-label={`Remove ${table.name}`} onClick={() => void run(() => deleteCafeTable(table.id))} className="flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 text-red-700 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
            </div>
          </article>;
        })}
        {tables.length === 0 && <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 md:col-span-2 xl:col-span-3">No tables have been added yet.</p>}
      </div>
    </section>
  );
};
