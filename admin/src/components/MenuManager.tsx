import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Eye,
  EyeOff,
  Flame,
  Leaf,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { createMenuItem, deleteMenuItem, updateMenuItem } from '../firebase';
import type { MenuCategory, MenuItemRecord } from '../types';

interface MenuManagerProps {
  items: MenuItemRecord[];
  onRefresh: () => Promise<void>;
  onSeedStarter: () => Promise<void>;
}

const CATEGORIES: { id: MenuCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Categories' },
  { id: 'breakfast', label: 'All Day Breakfast' },
  { id: 'french_toast_omelette', label: 'French Toast & Omelette' },
  { id: 'lunch', label: 'Lunch & Wraps' },
  { id: 'tramezzini', label: 'Tramezzini' },
  { id: 'burgers', label: 'Burgers' },
  { id: 'snacks_sides', label: 'Salads, Fries & Snacks' },
];

interface FormState {
  name: string;
  category: MenuCategory;
  price: string;
  description: string;
  imageUrl: string;
  tagsText: string;
  optionsText: string;
  isPopular: boolean;
  isSignature: boolean;
  isVegetarian: boolean;
  isSpicy: boolean;
  isAvailable: boolean;
}

const emptyForm = (): FormState => ({
  name: '',
  category: 'breakfast',
  price: '75',
  description: '',
  imageUrl: '',
  tagsText: '',
  optionsText: '',
  isPopular: false,
  isSignature: false,
  isVegetarian: false,
  isSpicy: false,
  isAvailable: true,
});

export const MenuManager: React.FC<MenuManagerProps> = ({
  items,
  onRefresh,
  onSeedStarter,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<MenuCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRecord | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.name.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [items, categoryFilter, search]);

  const openCreate = () => {
    setEditingItem(null);
    setForm(emptyForm());
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (item: MenuItemRecord) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      description: item.description,
      imageUrl: item.imageUrl,
      tagsText: item.tags.join(', '),
      optionsText: item.options.join(', '),
      isPopular: item.isPopular,
      isSignature: item.isSignature,
      isVegetarian: item.isVegetarian,
      isSpicy: item.isSpicy,
      isAvailable: item.isAvailable,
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
        category: form.category,
        price: Math.max(0, Number(form.price) || 0),
        description: form.description,
        imageUrl: form.imageUrl,
        isPopular: form.isPopular,
        isSignature: form.isSignature,
        isVegetarian: form.isVegetarian,
        isSpicy: form.isSpicy,
        isAvailable: form.isAvailable,
        tags: form.tagsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        options: form.optionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      if (editingItem) {
        await updateMenuItem(editingItem.id, payload);
      } else {
        await createMenuItem(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save menu item.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item: MenuItemRecord) => {
    await updateMenuItem(item.id, {
      name: item.name,
      category: item.category,
      price: item.price,
      description: item.description,
      imageUrl: item.imageUrl,
      isPopular: item.isPopular,
      isSignature: item.isSignature,
      isVegetarian: item.isVegetarian,
      isSpicy: item.isSpicy,
      isAvailable: !item.isAvailable,
      tags: item.tags,
      options: item.options,
    });
    await onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteMenuItem(id);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            Firestore Collection · menuItems
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Food & Café Menu
          </h2>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Add, edit, or toggle availability of dishes published to the Life Café menu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {items.length === 0 && (
            <button
              onClick={onSeedStarter}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs border border-zinc-200 flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Seed Starter Items
            </button>
          )}
          <button
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Menu Item
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-2xs">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search dishes, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                categoryFilter === cat.id
                  ? 'bg-black text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
          <Utensils className="w-10 h-10 text-zinc-300 mx-auto" />
          <h3 className="font-serif text-lg font-bold text-zinc-900">No menu items yet</h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Add your first dish or import starter items to publish them directly to the main Life Café website.
          </p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold"
          >
            Add First Menu Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className={`bg-white border rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between transition-all ${
                item.isAvailable ? 'border-zinc-200' : 'border-zinc-200 opacity-70'
              }`}
            >
              <div>
                {item.imageUrl ? (
                  <div className="h-40 bg-zinc-100 relative overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black text-white font-mono text-xs font-bold">
                      R{item.price}
                    </span>
                    {!item.isAvailable && (
                      <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-zinc-900/85 text-white font-mono text-[10px] font-bold uppercase">
                        Hidden
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="px-4 pt-4 flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase font-bold text-zinc-500">
                      {CATEGORIES.find((c) => c.id === item.category)?.label || item.category}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-black text-white font-mono text-xs font-bold">
                      R{item.price}
                    </span>
                  </div>
                )}

                <div className="p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold block">
                        {CATEGORIES.find((c) => c.id === item.category)?.label || item.category}
                      </span>
                      <h3 className="font-bold text-base text-zinc-900">{item.name}</h3>
                    </div>
                  </div>

                  <p className="text-xs text-zinc-600 line-clamp-2 font-sans">{item.description}</p>

                  <div className="flex flex-wrap gap-1 pt-1">
                    {item.isSignature && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-zinc-900 text-white text-[10px] font-bold">
                        <Star className="w-2.5 h-2.5" /> Signature
                      </span>
                    )}
                    {item.isPopular && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                        Popular
                      </span>
                    )}
                    {item.isVegetarian && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                        <Leaf className="w-2.5 h-2.5" /> Veg
                      </span>
                    )}
                    {item.isSpicy && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-bold">
                        <Flame className="w-2.5 h-2.5" /> Spicy
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="px-4 py-3 border-t border-zinc-100 flex items-center justify-between gap-2 bg-zinc-50/50">
                <button
                  onClick={() => handleToggleAvailability(item)}
                  className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1"
                >
                  {item.isAvailable ? (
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
                    onClick={() => openEdit(item)}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                    aria-label={`Edit ${item.name}`}
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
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
                {editingItem ? `Edit ${editingItem.name}` : 'Add Menu Item'}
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
                    Item Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Sunrise Avo Toastie"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Category *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as MenuCategory })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Price (ZAR) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-mono focus:outline-none focus:border-zinc-900"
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
                  placeholder="Describe ingredients, preparation, and sides..."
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.tagsText}
                    onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                    placeholder="Hearty, Best Seller"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Add-on Options (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.optionsText}
                    onChange={(e) => setForm({ ...form, optionsText: e.target.value })}
                    placeholder="Add Avocado (+R15), Cheese (+R12)"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                {[
                  { key: 'isAvailable', label: 'Visible on Menu' },
                  { key: 'isPopular', label: 'Popular' },
                  { key: 'isSignature', label: 'Signature' },
                  { key: 'isVegetarian', label: 'Vegetarian' },
                  { key: 'isSpicy', label: 'Spicy' },
                ].map((toggle) => {
                  const active = form[toggle.key as keyof FormState] as boolean;
                  return (
                    <button
                      type="button"
                      key={toggle.key}
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          [toggle.key]: !active,
                        }))
                      }
                      className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-between ${
                        active
                          ? 'bg-black text-white border-black'
                          : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                      }`}
                    >
                      <span>{toggle.label}</span>
                      {active && <Check className="w-3.5 h-3.5" />}
                    </button>
                  );
                })}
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
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Menu Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
