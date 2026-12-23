import React, { useMemo, useState } from 'react';
import {
  Check,
  Coffee,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { createCoffeeDrink, deleteCoffeeDrink, updateCoffeeDrink } from '../firebase';
import type { CoffeeDrinkRecord } from '../types';
import { MediaGalleryPicker } from './MediaGalleryPicker';
import type { CafeMediaItem } from '../types';

interface DrinksManagerProps {
  drinks: CoffeeDrinkRecord[];
  onRefresh: () => Promise<void>;
}

interface DrinkFormState {
  name: string;
  price: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  caffeineLevel: 'high' | 'medium' | 'decaf';
  temp: 'hot' | 'iced' | 'both';
  isSignature: boolean;
  isAvailable: boolean;
  labels: string[];
  labelDraft: string;
  sizesText: string;
  stockQuantityText: string;
  choiceGroupsText: string;
}

const SUGGESTED_LABELS = [
  'Signature Drink',
  'House Blend',
  'Seasonal',
  'Dairy-Free',
  'Best Seller',
];

const emptyForm = (): DrinkFormState => ({
  name: '',
  price: '45',
  description: '',
  imageUrl: '',
  mediaItems: [],
  caffeineLevel: 'medium',
  temp: 'hot',
  isSignature: false,
  isAvailable: true,
  labels: [],
  labelDraft: '',
  sizesText: '',
  stockQuantityText: '',
  choiceGroupsText: '',
});

export const DrinksManager: React.FC<DrinksManagerProps> = ({ drinks, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'hot' | 'iced' | 'both' | 'signature'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CoffeeDrinkRecord | null>(null);
  const [form, setForm] = useState<DrinkFormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filteredDrinks = useMemo(() => {
    return drinks.filter((drink) => {
      if (filterMode === 'signature' && !drink.isSignature) return false;
      if (
        (filterMode === 'hot' || filterMode === 'iced' || filterMode === 'both') &&
        drink.temp !== filterMode
      ) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          drink.name.toLowerCase().includes(q) ||
          drink.description.toLowerCase().includes(q) ||
          drink.flavorNotes.some((n) => n.toLowerCase().includes(q)) ||
          (drink.isSignature && 'signature drink'.includes(q))
        );
      }
      return true;
    });
  }, [drinks, filterMode, search]);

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
      mediaItems: drink.mediaItems?.length ? drink.mediaItems : drink.imageUrl ? [{ url: drink.imageUrl, type: 'image' }] : [],
      caffeineLevel: drink.caffeineLevel,
      temp: drink.temp,
      isSignature: drink.isSignature,
      isAvailable: drink.isAvailable,
      labels: drink.flavorNotes,
      labelDraft: '',
      sizesText: (drink.sizes || []).map((size) => `${size.label}|${size.priceDelta}|${size.description}|${size.imageUrl || ''}`).join('\n'),
      stockQuantityText: drink.stockQuantity == null ? '' : String(drink.stockQuantity),
      choiceGroupsText: (drink.choiceGroups || []).map((group) => `${group.name}|${group.minSelections}|${group.maxSelections}|${group.options.map((option) => `${option.label}:${option.priceDelta}`).join(', ')}`).join('\n'),
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const addLabel = (raw: string) => {
    const clean = raw.trim().slice(0, 60);
    if (!clean) return;
    if (clean.toLowerCase() === 'signature drink' || clean.toLowerCase() === 'signature') {
      setForm((prev) => ({ ...prev, isSignature: true, labelDraft: '' }));
      return;
    }
    setForm((prev) => {
      if (prev.labels.some((l) => l.toLowerCase() === clean.toLowerCase())) {
        return { ...prev, labelDraft: '' };
      }
      return {
        ...prev,
        labels: [...prev.labels, clean].slice(0, 10),
        labelDraft: '',
      };
    });
  };

  const removeLabel = (label: string) => {
    setForm((prev) => ({
      ...prev,
      labels: prev.labels.filter((l) => l !== label),
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const pendingDraft = form.labelDraft.trim();
      let allLabels = [...form.labels];
      let isSig = form.isSignature;

      if (pendingDraft) {
        for (const piece of pendingDraft.split(',').map((s) => s.trim()).filter(Boolean)) {
          if (piece.toLowerCase().includes('signature')) {
            isSig = true;
          } else if (!allLabels.some((l) => l.toLowerCase() === piece.toLowerCase())) {
            allLabels.push(piece);
          }
        }
      }

      const payload = {
        name: form.name,
        price: Math.max(0, Number(form.price) || 0),
        description: form.description,
        imageUrl: form.imageUrl,
        mediaItems: form.mediaItems,
        caffeineLevel: form.caffeineLevel,
        temp: form.temp,
        isSignature: isSig,
        isAvailable: form.isAvailable,
        flavorNotes: allLabels.slice(0, 10),
        sizes: form.sizesText.split('\n').map((line) => { const [label, delta, description, imageUrl] = line.split('|').map((part) => part.trim()); return { label, priceDelta: Number(delta) || 0, description: description || '', imageUrl: imageUrl || '' }; }).filter((size) => size.label).slice(0, 12),
        stockQuantity: form.stockQuantityText.trim() === '' ? null : Math.max(0, Number(form.stockQuantityText) || 0),
        choiceGroups: form.choiceGroupsText.split('\n').map((line) => { const [name, minText, maxText, choicesText] = line.split('|').map((part) => part.trim()); const options = (choicesText || '').split(',').map((choice) => { const match = choice.trim().match(/^(.*?)\s*:\s*(\d+(?:\.\d+)?)\s*$/); return { label: (match ? match[1] : choice).trim(), priceDelta: match ? Number(match[2]) : 0 }; }).filter((option) => option.label).slice(0, 20); return { name, minSelections: Math.max(0, Number(minText) || 0), maxSelections: Math.max(1, Math.min(options.length || 1, Number(maxText) || 1)), options }; }).filter((group) => group.name && group.options.length).slice(0, 8),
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
      mediaItems: drink.mediaItems || [],
      caffeineLevel: drink.caffeineLevel,
      temp: drink.temp,
      isSignature: drink.isSignature,
      isAvailable: !drink.isAvailable,
      flavorNotes: drink.flavorNotes,
      sizes: drink.sizes || [],
      stockQuantity: drink.stockQuantity ?? null,
      choiceGroups: drink.choiceGroups || [],
    });
    await onRefresh();
  };

  const liveCount = drinks.filter((d) => d.isAvailable).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">
            Firestore Collection · coffeeDrinks · {liveCount} live of {drinks.length}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Drinks
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Manage espresso, chai, iced drinks, and custom labels such as Signature Drink.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm self-start sm:self-auto min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Drink</span>
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search drinks or labels..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900 min-h-[40px]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Drinks' },
            { id: 'signature', label: 'Signature Drink' },
            { id: 'hot', label: 'Hot' },
            { id: 'iced', label: 'Iced' },
            { id: 'both', label: 'Hot & Iced' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id as typeof filterMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                filterMode === tab.id
                  ? 'bg-black text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredDrinks.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
          <Coffee className="w-10 h-10 text-zinc-300 mx-auto" />
          <h2 className="font-serif text-lg font-bold text-zinc-900">
            {drinks.length === 0 ? 'No drinks added yet' : 'No matching drinks'}
          </h2>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            {drinks.length === 0
              ? 'Add coffees, chais, and cold beverages with custom labels to publish them to the Drinks menu.'
              : 'Try adjusting your search or filter tabs.'}
          </p>
          {drinks.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold min-h-[44px]"
            >
              Add First Drink
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDrinks.map((drink) => {
            const hasImage = Boolean(drink.imageUrl) && !brokenImages[drink.id];
            return (
              <div
                key={drink.id}
                className={`bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between transition-opacity ${
                  drink.isAvailable ? '' : 'opacity-70'
                }`}
              >
                <div>
                  {drink.imageUrl && (
                    <div className="h-40 bg-zinc-100 relative overflow-hidden flex items-center justify-center">
                      {hasImage ? (
                        <img
                          src={drink.imageUrl}
                          alt={drink.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [drink.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-zinc-400">
                          <Coffee className="w-7 h-7" />
                          <span className="text-[11px] font-medium">{drink.name}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-zinc-500 block">
                          {drink.temp} · {drink.caffeineLevel} caffeine
                          {!drink.isAvailable ? ' · Hidden' : ''}
                        </span>
                        <h3 className="font-bold text-base text-zinc-900 truncate">
                          {drink.name}
                        </h3>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-bold text-zinc-900 shrink-0">
                        R{drink.price}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 line-clamp-2 font-sans">
                      {drink.description}
                    </p>

                    {(drink.isSignature || drink.flavorNotes.length > 0) && (
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1 pt-1 text-[11px] text-zinc-600">
                        {drink.isSignature && (
                          <span className="inline-flex items-center gap-1 font-semibold text-zinc-900">
                            <Star className="w-3 h-3" /> Signature Drink
                          </span>
                        )}
                        {drink.flavorNotes.map((note, idx) => (
                          <React.Fragment key={note}>
                            {(drink.isSignature || idx > 0) && (
                              <span aria-hidden="true" className="text-zinc-300">
                                ·
                              </span>
                            )}
                            <span>{note}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-zinc-100 flex items-center justify-between gap-2 bg-zinc-50/50">
                  <button
                    type="button"
                    onClick={() => handleToggle(drink)}
                    className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1.5 min-h-[36px]"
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
                      type="button"
                      onClick={() => openEdit(drink)}
                      aria-label={`Edit ${drink.name}`}
                      className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === drink.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteCoffeeDrink(drink.id);
                            setConfirmDeleteId(null);
                            await onRefresh();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 text-[11px] font-bold"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(drink.id)}
                        aria-label={`Delete ${drink.name}`}
                        className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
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
                {editing ? `Edit ${editing.name}` : 'Add Drink'}
              </h3>
              <button
                type="button"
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
                    placeholder="e.g. Dirty Chai Latte"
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

                <div className="sm:col-span-2">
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
              </div>

              {/* Manual Labels / Tags Builder */}
              <div className="space-y-2.5 rounded-xl bg-zinc-50 border border-zinc-200 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-zinc-800 flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" />
                    <span>Drink Labels & Tags</span>
                  </label>
                  <span className="text-[11px] font-mono text-zinc-400">
                    {form.labels.length + (form.isSignature ? 1 : 0)} added
                  </span>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.labelDraft}
                    onChange={(e) => setForm({ ...form, labelDraft: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addLabel(form.labelDraft);
                      }
                    }}
                    placeholder="Type a label (e.g. Signature Drink, Oat Milk)"
                    className="flex-1 px-3 py-2 rounded-lg bg-white border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                  />
                  <button
                    type="button"
                    onClick={() => addLabel(form.labelDraft)}
                    className="px-3 py-2 rounded-lg bg-black text-white text-xs font-bold whitespace-nowrap shrink-0"
                  >
                    Add Label
                  </button>
                </div>

                {/* Quick Label Presets */}
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_LABELS.map((preset) => {
                    const isActive =
                      preset === 'Signature Drink'
                        ? form.isSignature
                        : form.labels.some((l) => l.toLowerCase() === preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => {
                          if (preset === 'Signature Drink') {
                            setForm((prev) => ({ ...prev, isSignature: !prev.isSignature }));
                          } else if (isActive) {
                            removeLabel(preset);
                          } else {
                            addLabel(preset);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                          isActive
                            ? 'bg-black text-white border-black'
                            : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {isActive ? '✓ ' : '+ '}
                        {preset}
                      </button>
                    );
                  })}
                </div>

                {/* Active Labels */}
                {(form.isSignature || form.labels.length > 0) && (
                  <div className="flex flex-wrap gap-1.5 pt-1 border-t border-zinc-200/80">
                    {form.isSignature && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, isSignature: false }))}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[11px] font-bold"
                      >
                        <Star className="w-3 h-3" />
                        <span>Signature Drink</span>
                        <X className="w-3 h-3 opacity-80" />
                      </button>
                    )}
                    {form.labels.map((label) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => removeLabel(label)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-zinc-300 text-zinc-800 text-[11px] font-semibold"
                      >
                        <span>{label}</span>
                        <X className="w-3 h-3 text-zinc-500" />
                      </button>
                    ))}
                  </div>
                )}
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
                <label className="block text-xs font-bold text-zinc-800 mb-1">Drink sizes</label>
                <textarea rows={3} value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })} placeholder={'Regular|0|250ml cup|\nLarge|12|Large 400ml cup|https://...'} className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs" />
                <p className="mt-1 text-[11px] text-zinc-500">One size per line: name | extra price | description | optional image URL.</p>
              </div>
              <div><label className="block text-xs font-bold text-zinc-800 mb-1">Available today</label><input type="number" min="0" max="100000" step="1" value={form.stockQuantityText} onChange={(e) => setForm({ ...form, stockQuantityText: e.target.value })} placeholder="Blank means unlimited" className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm" /><p className="mt-1 text-[11px] text-zinc-500">Paid orders deduct stock; staff-cancelled unpaid orders release reservations.</p></div>
              <div><label className="block text-xs font-bold text-zinc-800 mb-1">Drink flavour choices</label><textarea rows={3} value={form.choiceGroupsText} onChange={(e) => setForm({ ...form, choiceGroupsText: e.target.value })} placeholder={'Flavour|1|1|Mango, Passion fruit, House blend'} className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs" /><p className="mt-1 text-[11px] text-zinc-500">One group per line: group name | minimum picks | maximum picks | choices. Add optional prices as Choice:15.</p></div>

              <MediaGalleryPicker
                value={form.mediaItems}
                onChange={(mediaItems) => setForm({ ...form, mediaItems, imageUrl: mediaItems.find((media) => media.type === 'image')?.url || '' })}
              />

              <button
                type="button"
                onClick={() => setForm({ ...form, isAvailable: !form.isAvailable })}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                  form.isAvailable
                    ? 'bg-black text-white border-black'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`}
              >
                <span>Visible on Site</span>
                {form.isAvailable && <Check className="w-3.5 h-3.5" />}
              </button>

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
