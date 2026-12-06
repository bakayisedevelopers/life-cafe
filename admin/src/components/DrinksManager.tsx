import React, { useState } from 'react';
import {
  Check,
  Coffee,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { createCoffeeDrink, deleteCoffeeDrink, updateCoffeeDrink } from '../firebase';
import type { CoffeeDrinkRecord } from '../types';

interface DrinksManagerProps {
  drinks: CoffeeDrinkRecord[];
  onRefresh: () => Promise<void>;
}

interface DrinkFormState {
  name: string;
  price: string;
  description: string;
  imageUrl: string;
  caffeineLevel: 'high' | 'medium' | 'decaf';
  temp: 'hot' | 'iced' | 'both';
  isSignature: boolean;
  isAvailable: boolean;
  flavorNotesText: string;
}

const emptyForm = (): DrinkFormState => ({
  name: '',
  price: '45',
  description: '',
  imageUrl: '',
  caffeineLevel: 'medium',
  temp: 'hot',
  isSignature: false,
  isAvailable: true,
  flavorNotesText: '',
});

export const DrinksManager: React.FC<DrinksManagerProps> = ({ drinks, onRefresh }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoffeeDrinkRecord | null>(null);
  const [form, setForm] = useState<DrinkFormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (drink: CoffeeDrinkRecord) => {
    setEditing(drink);
    setForm({
      name: drink.name,
      price: String(drink.price),
      description: drink.description,
      imageUrl: drink.imageUrl,
      caffeineLevel: drink.caffeineLevel,
      temp: drink.temp,
      isSignature: drink.isSignature,
      isAvailable: drink.isAvailable,
      flavorNotesText: drink.flavorNotes.join(', '),
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const payload = {
        name: form.name,
        price: Math.max(0, Number(form.price) || 0),
        description: form.description,
        imageUrl: form.imageUrl,
        caffeineLevel: form.caffeineLevel,
        temp: form.temp,
        isSignature: form.isSignature,
        isAvailable: form.isAvailable,
        flavorNotes: form.flavorNotesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editing) {
        await updateCoffeeDrink(editing.id, payload);
      } else {
        await createCoffeeDrink(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save drink.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (drink: CoffeeDrinkRecord) => {
    await updateCoffeeDrink(drink.id, {
      name: drink.name,
      price: drink.price,
      description: drink.description,
      imageUrl: drink.imageUrl,
      caffeineLevel: drink.caffeineLevel,
      temp: drink.temp,
      isSignature: drink.isSignature,
      isAvailable: !drink.isAvailable,
      flavorNotes: drink.flavorNotes,
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            Firestore Collection · coffeeDrinks
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Signature Drinks & Coffee Bar
          </h2>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Manage espresso creations, Dirty Chais, iced beverages, and tasting notes.
          </p>
        </div>

        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Drink
        </button>
      </div>

      {drinks.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
          <Coffee className="w-10 h-10 text-zinc-300 mx-auto" />
          <h3 className="font-serif text-lg font-bold text-zinc-900">No drinks added yet</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Add your specialty coffees, Dirty Chai specials, and iced drinks to publish them to the Drinks Bar.
          </p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold"
          >
            Add First Drink
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {drinks.map((drink) => (
            <div
              key={drink.id}
              className={`bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between ${
                drink.isAvailable ? '' : 'opacity-70'
              }`}
            >
              <div>
                {drink.imageUrl && (
                  <div className="h-40 bg-zinc-100 relative overflow-hidden">
                    <img
                      src={drink.imageUrl}
                      alt={drink.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black text-white font-mono text-xs font-bold">
                      R{drink.price}
                    </span>
                  </div>
                )}

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold block">
                        {drink.temp} · {drink.caffeineLevel} caffeine
                      </span>
                      <h3 className="font-bold text-base text-zinc-900">{drink.name}</h3>
                    </div>
                    {!drink.imageUrl && (
                      <span className="px-2.5 py-0.5 rounded-full bg-black text-white font-mono text-xs font-bold">
                        R{drink.price}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-zinc-600 line-clamp-2 font-sans">{drink.description}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {drink.isSignature && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-900 text-white text-[10px] font-bold">
                        <Star className="w-2.5 h-2.5" /> Signature
                      </span>
                    )}
                    {drink.flavorNotes.map((note) => (
                      <span
                        key={note}
                        className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700 text-[10px] font-medium border border-zinc-200"
                      >
                        {note}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-100 flex items-center justify-between gap-2 bg-zinc-50/50">
                <button
                  onClick={() => handleToggle(drink)}
                  className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1"
                >
                  {drink.isAvailable ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Live</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(drink)}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      await deleteCoffeeDrink(drink.id);
                      await onRefresh();
                    }}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-serif text-xl font-bold text-zinc-900">
                {editing ? `Edit ${editing.name}` : 'Add Signature Drink'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Drink Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Signature Dirty Chai Latte"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Price (ZAR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-mono focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Serving Temperature
                  </label>
                  <select
                    value={form.temp}
                    onChange={(e) =>
                      setForm({ ...form, temp: e.target.value as DrinkFormState['temp'] })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    <option value="hot">Hot</option>
                    <option value="iced">Iced</option>
                    <option value="both">Both (Hot or Iced)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Caffeine Level
                  </label>
                  <select
                    value={form.caffeineLevel}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        caffeineLevel: e.target.value as DrinkFormState['caffeineLevel'],
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="decaf">Decaf</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Flavor Notes (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.flavorNotesText}
                    onChange={(e) => setForm({ ...form, flavorNotesText: e.target.value })}
                    placeholder="Cinnamon, Rich Espresso"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isAvailable: !form.isAvailable })}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between ${
                    form.isAvailable
                      ? 'bg-black text-white border-black'
                      : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`}
                >
                  <span>Visible on Site</span>
                  {form.isAvailable && <Check className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, isSignature: !form.isSignature })}
                  className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between ${
                    form.isSignature
                      ? 'bg-black text-white border-black'
                      : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                  }`}
                >
                  <span>Signature Drink</span>
                  {form.isSignature && <Check className="w-3.5 h-3.5" />}
                </button>
              </div>

              {errorMsg && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {errorMsg}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-black text-white text-xs font-extrabold hover:bg-zinc-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Drink'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
