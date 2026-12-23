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
import { MediaGalleryPicker } from './MediaGalleryPicker';
import type { CafeMediaItem } from '../types';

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
  mediaItems: CafeMediaItem[];
  tagsText: string;
  optionsText: string;
  sizesText: string;
  stockQuantityText: string;
  choiceGroupsText: string;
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
  mediaItems: [],
  tagsText: '',
  optionsText: '',
  sizesText: '',
  stockQuantityText: '',
  choiceGroupsText: '',
  isPopular: false,
  isSignature: false,
  isVegetarian: false,
  isSpicy: false,
  isAvailable: true,
});

const parseSizes = (text: string) => text.split('\n').map((line) => {
  const [label, priceDelta, description, imageUrl] = line.split('|').map((part) => part.trim());
  return { label, priceDelta: Number(priceDelta) || 0, description: description || '', imageUrl: imageUrl || '' };
}).filter((size) => size.label).slice(0, 12);

const parseChoiceGroups = (text: string) => text.split('\n').map((line) => {
  const [name, minText, maxText, choicesText] = line.split('|').map((part) => part.trim());
  const options = (choicesText || '').split(',').map((choice) => {
    const match = choice.trim().match(/^(.*?)\s*:\s*(\d+(?:\.\d+)?)\s*$/);
    return { label: (match ? match[1] : choice).trim(), priceDelta: match ? Number(match[2]) : 0 };
  }).filter((option) => option.label).slice(0, 20);
  return { name, minSelections: Math.max(0, Number(minText) || 0), maxSelections: Math.max(1, Math.min(options.length || 1, Number(maxText) || 1)), options };
}).filter((group) => group.name && group.options.length).slice(0, 8);

export const MenuManager: React.FC<MenuManagerProps> = ({
  items,
  onRefresh,
  onSeedStarter,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<MenuCategory | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'hidden'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRecord | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter === 'live' && !item.isAvailable) return false;
      if (statusFilter === 'hidden' && item.isAvailable) return false;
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
  }, [items, categoryFilter, statusFilter, search]);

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
      mediaItems: item.mediaItems?.length ? item.mediaItems : item.imageUrl ? [{ url: item.imageUrl, type: 'image' }] : [],
      tagsText: item.tags.join(', '),
      optionsText: item.options.join(', '),
      sizesText: item.sizes.map((size) => `${size.label}|${size.priceDelta}|${size.description}|${size.imageUrl || ''}`).join('\n'),
      stockQuantityText: item.stockQuantity == null ? '' : String(item.stockQuantity),
      choiceGroupsText: (item.choiceGroups || []).map((group) => `${group.name}|${group.minSelections}|${group.maxSelections}|${group.options.map((option) => `${option.label}:${option.priceDelta}`).join(', ')}`).join('\n'),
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
        mediaItems: form.mediaItems,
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
        sizes: parseSizes(form.sizesText),
        stockQuantity: form.stockQuantityText.trim() === '' ? null : Math.max(0, Number(form.stockQuantityText) || 0),
        choiceGroups: parseChoiceGroups(form.choiceGroupsText),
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
      mediaItems: item.mediaItems || [],
      isPopular: item.isPopular,
      isSignature: item.isSignature,
      isVegetarian: item.isVegetarian,
      isSpicy: item.isSpicy,
      isAvailable: !item.isAvailable,
      tags: item.tags,
      options: item.options,
      sizes: item.sizes || [],
      stockQuantity: item.stockQuantity ?? null,
      choiceGroups: item.choiceGroups || [],
    });
    await onRefresh();
  };

  const handleDelete = async (id: string) => {
    await deleteMenuItem(id);
    setConfirmDeleteId(null);
    await onRefresh();
  };

  const liveCount = items.filter((i) => i.isAvailable).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">
            Firestore Collection · menuItems · {liveCount} live of {items.length}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Menus
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Add, edit, or toggle availability of dishes published to the Life Café menu.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {items.length === 0 && (
            <button
              type="button"
              onClick={onSeedStarter}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs border border-zinc-200 flex items-center gap-1.5 min-h-[44px]"
            >
              <Sparkles className="w-4 h-4" />
              <span>Seed Starter</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Menu Item</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search dishes, ingredients, tags..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900 min-h-[40px]"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100 self-start sm:self-auto">
            {[
              { id: 'all', label: 'All' },
              { id: 'live', label: 'Live' },
              { id: 'hidden', label: 'Hidden' },
            ].map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id as typeof statusFilter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  statusFilter === s.id
                    ? 'bg-white text-zinc-900 shadow-2xs'
                    : 'text-zinc-600 hover:text-zinc-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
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
          <h2 className="font-serif text-lg font-bold text-zinc-900">
            {items.length === 0 ? 'No menu items yet' : 'No matching dishes'}
          </h2>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            {items.length === 0
              ? 'Add your first dish or import starter items to publish them directly to the main Life Café menu.'
              : 'Try adjusting your search query, status filter, or category selection.'}
          </p>
          {items.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold min-h-[44px]"
            >
              Add First Menu Item
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const categoryLabel =
              CATEGORIES.find((c) => c.id === item.category)?.label || item.category;
            const hasImage = Boolean(item.imageUrl) && !brokenImages[item.id];

            return (
              <div
                key={item.id}
                className={`bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between transition-opacity ${
                  item.isAvailable ? '' : 'opacity-70'
                }`}
              >
                <div>
                  {item.imageUrl && (
                    <div className="h-40 bg-zinc-100 relative overflow-hidden flex items-center justify-center">
                      {hasImage ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-zinc-400">
                          <Utensils className="w-7 h-7" />
                          <span className="text-[11px] font-medium">{item.name}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[11px] font-mono text-zinc-500 block">
                          {categoryLabel}
                          {!item.isAvailable ? ' · Hidden' : ''}
                        </span>
                        <h3 className="font-bold text-base text-zinc-900 truncate">
                          {item.name}
                        </h3>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-bold text-zinc-900 shrink-0">
                        R{item.price}
                      </span>
                    </div>

                    <p className="text-xs text-zinc-600 line-clamp-2 font-sans">
                      {item.description}
                    </p>

                    {(item.isSignature ||
                      item.isPopular ||
                      item.isVegetarian ||
                      item.isSpicy ||
                      item.tags.length > 0) && (
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-1 text-[11px] text-zinc-600">
                        {item.isSignature && (
                          <span className="inline-flex items-center gap-1 font-semibold text-zinc-900">
                            <Star className="w-3 h-3" /> Signature
                          </span>
                        )}
                        {item.isPopular && <span>Popular</span>}
                        {item.isVegetarian && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <Leaf className="w-3 h-3" /> Vegetarian
                          </span>
                        )}
                        {item.isSpicy && (
                          <span className="inline-flex items-center gap-1 text-red-700">
                            <Flame className="w-3 h-3" /> Spicy
                          </span>
                        )}
                        {item.tags.map((tag) => (
                          <span key={tag} className="text-zinc-500">
                            · {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-zinc-100 flex items-center justify-between gap-2 bg-zinc-50/50">
                  <button
                    type="button"
                    onClick={() => handleToggleAvailability(item)}
                    className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1.5 min-h-[36px]"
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
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600"
                        aria-label={`Delete ${item.name}`}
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

              <MediaGalleryPicker
                value={form.mediaItems}
                onChange={(mediaItems) => setForm({ ...form, mediaItems, imageUrl: mediaItems.find((media) => media.type === 'image')?.url || '' })}
              />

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
                    Flavours, sauces and add-on choices (comma-separated)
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

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Meal sizes and drink sizes</label>
                <textarea rows={4} value={form.sizesText} onChange={(e) => setForm({ ...form, sizesText: e.target.value })}
                  placeholder={'One size|0|Standard serving||\nMedium|20|Larger chips and a 500ml drink|https://...\nLarge|35|Extra chips and a 750ml drink|'}
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900" />
                <p className="mt-1 text-[11px] text-zinc-500">One size per line: name | extra price | what is included | optional image URL.</p>
              </div>
              <div><label className="block text-xs font-bold text-zinc-800 mb-1">Available today</label><input type="number" min="0" max="100000" step="1" value={form.stockQuantityText} onChange={(e) => setForm({ ...form, stockQuantityText: e.target.value })} placeholder="Blank means unlimited" className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm" /><p className="mt-1 text-[11px] text-zinc-500">Orders reserve stock when checkout starts. Paid orders deduct it; staff-cancelled unpaid orders release it.</p></div>
              <div><label className="block text-xs font-bold text-zinc-800 mb-1">Required sides and selectable choices</label><textarea rows={3} value={form.choiceGroupsText} onChange={(e) => setForm({ ...form, choiceGroupsText: e.target.value })} placeholder={'Sides|2|2|Creamed spinach, Chips, Salad\nSauce|0|1|BBQ sauce, Peri-peri'} className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs" /><p className="mt-1 text-[11px] text-zinc-500">One group per line: group name | minimum picks | maximum picks | choices. Add optional prices as Choice:15.</p></div>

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
