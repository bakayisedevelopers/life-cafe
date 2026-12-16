import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  createServiceCatalogue,
  deleteServiceCatalogue,
  updateServiceCatalogue,
} from '../firebase';
import type { ServiceCatalogueRecord } from '../types';
import { MediaGalleryPicker } from './MediaGalleryPicker';
import type { CafeMediaItem } from '../types';

interface CateringPageProps {
  services: ServiceCatalogueRecord[];
  onRefresh: () => Promise<void>;
  onSeedStarter: () => Promise<void>;
}

interface CateringFormState {
  title: string;
  serviceType: 'catering' | 'coffee_bar';
  price: string;
  priceUnit: string;
  serves: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  highlightsText: string;
  isActive: boolean;
}

const emptyForm = (): CateringFormState => ({
  title: '',
  serviceType: 'catering',
  price: '120',
  priceUnit: 'per person',
  serves: '10 - 20 guests',
  description: '',
  imageUrl: '',
  mediaItems: [],
  highlightsText: '',
  isActive: true,
});

export const CateringPage: React.FC<CateringPageProps> = ({
  services,
  onRefresh,
  onSeedStarter,
}) => {
  const cateringItems = useMemo(
    () =>
      services.filter(
        (s) => s.serviceType === 'catering' || s.serviceType === 'coffee_bar'
      ),
    [services]
  );

  const [typeFilter, setTypeFilter] = useState<'all' | 'catering' | 'coffee_bar'>('all');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCatalogueRecord | null>(null);
  const [form, setForm] = useState<CateringFormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    return cateringItems.filter((item) => {
      if (typeFilter !== 'all' && item.serviceType !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.description.toLowerCase().includes(q) ||
          item.highlights.some((h) => h.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [cateringItems, typeFilter, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (svc: ServiceCatalogueRecord) => {
    setEditing(svc);
    setForm({
      title: svc.title,
      serviceType: svc.serviceType === 'coffee_bar' ? 'coffee_bar' : 'catering',
      price: String(svc.price),
      priceUnit: svc.priceUnit,
      serves: svc.serves,
      description: svc.description,
      imageUrl: svc.imageUrl,
      mediaItems: svc.mediaItems?.length ? svc.mediaItems : svc.imageUrl ? [{ url: svc.imageUrl, type: 'image' }] : [],
      highlightsText: svc.highlights.join(', '),
      isActive: svc.isActive,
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
        title: form.title,
        serviceType: form.serviceType,
        price: Math.max(0, Number(form.price) || 0),
        priceUnit: form.priceUnit,
        serves: form.serves,
        description: form.description,
        imageUrl: form.imageUrl,
        mediaItems: form.mediaItems,
        highlights: form.highlightsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isActive: form.isActive,
      };
      if (editing) {
        await updateServiceCatalogue(editing.id, payload);
      } else {
        await createServiceCatalogue(payload);
      }
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save catering package.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (svc: ServiceCatalogueRecord) => {
    await updateServiceCatalogue(svc.id, {
      title: svc.title,
      serviceType: svc.serviceType,
      price: svc.price,
      priceUnit: svc.priceUnit,
      serves: svc.serves,
      description: svc.description,
      imageUrl: svc.imageUrl,
      mediaItems: svc.mediaItems || [],
      highlights: svc.highlights,
      isActive: !svc.isActive,
    });
    await onRefresh();
  };

  const activeCount = cateringItems.filter((i) => i.isActive).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">
            Firestore Collection · serviceCatalogues · {activeCount} active of {cateringItems.length}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Catering
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Create and manage catering platters and mobile espresso bar packages published to the site.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {cateringItems.length === 0 && (
            <button
              type="button"
              onClick={() => onSeedStarter()}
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
            <span>Add Package</span>
          </button>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search catering platters or highlights..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900 min-h-[40px]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Catering' },
            { id: 'catering', label: 'Catering Platters' },
            { id: 'coffee_bar', label: 'Mobile Coffee Bar' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id as typeof typeFilter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors min-h-[36px] ${
                typeFilter === tab.id
                  ? 'bg-black text-white'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
          <UtensilsCrossed className="w-10 h-10 text-zinc-300 mx-auto" />
          <h2 className="font-serif text-lg font-bold text-zinc-900">
            {cateringItems.length === 0 ? 'No catering packages yet' : 'No matching packages'}
          </h2>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            {cateringItems.length === 0
              ? 'Add breakfast platters, business lunch boards, or mobile espresso bars to publish them to the Catering feed.'
              : 'Try adjusting your search or filter.'}
          </p>
          {cateringItems.length === 0 && (
            <button
              type="button"
              onClick={openCreate}
              className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold min-h-[44px]"
            >
              Add First Package
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const hasImage = Boolean(item.imageUrl) && !brokenImages[item.id];
            return (
              <div
                key={item.id}
                className={`bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between transition-opacity ${
                  item.isActive ? '' : 'opacity-70'
                }`}
              >
                <div>
                  {item.imageUrl && (
                    <div className="h-44 bg-zinc-100 relative overflow-hidden flex items-center justify-center">
                      {hasImage ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-zinc-400">
                          <UtensilsCrossed className="w-7 h-7" />
                          <span className="text-[11px] font-medium">{item.title}</span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-zinc-500">
                          {item.serviceType === 'coffee_bar'
                            ? 'Mobile Coffee Bar'
                            : 'Catering Platter'}
                          {item.serves ? ` · ${item.serves}` : ''}
                          {!item.isActive ? ' · Hidden' : ''}
                        </p>
                        <h2 className="font-serif text-lg font-bold text-zinc-900 mt-0.5">
                          {item.title}
                        </h2>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="font-mono tabular-nums text-lg font-bold text-zinc-900 block">
                          {item.price > 0 ? `R${item.price}` : 'Custom'}
                        </span>
                        {item.priceUnit && (
                          <span className="text-[11px] text-zinc-500 block">
                            {item.priceUnit}
                          </span>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-zinc-600 leading-relaxed font-sans">
                      {item.description}
                    </p>

                    {item.highlights.length > 0 && (
                      <div className="space-y-1 pt-1">
                        {item.highlights.map((h) => (
                          <div key={h} className="flex items-center gap-1.5 text-xs text-zinc-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{h}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-5 py-3 border-t border-zinc-100 flex items-center justify-between bg-zinc-50/50">
                  <button
                    type="button"
                    onClick={() => handleToggle(item)}
                    className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1.5 min-h-[36px]"
                  >
                    {item.isActive ? (
                      <>
                        <Eye className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Active</span>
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
                      aria-label={`Edit ${item.title}`}
                      className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteServiceCatalogue(item.id);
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
                        onClick={() => setConfirmDeleteId(item.id)}
                        aria-label={`Delete ${item.title}`}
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
                {editing ? `Edit ${editing.title}` : 'Add Catering Package'}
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
                    Package Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Morning Fellowship & Breakfast Platter"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Catering Type *
                  </label>
                  <select
                    value={form.serviceType}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        serviceType: e.target.value as CateringFormState['serviceType'],
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    <option value="catering">Catering Platters</option>
                    <option value="coffee_bar">Mobile Coffee Bar</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Serves / Guest Count
                  </label>
                  <input
                    type="text"
                    value={form.serves}
                    onChange={(e) => setForm({ ...form, serves: e.target.value })}
                    placeholder="e.g. 10 - 15 guests"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Price (ZAR, 0 for custom quote)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm font-mono focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Pricing Unit
                  </label>
                  <input
                    type="text"
                    value={form.priceUnit}
                    onChange={(e) => setForm({ ...form, priceUnit: e.target.value })}
                    placeholder="e.g. per person, per platter"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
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
                  Included Items / Highlights (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.highlightsText}
                  onChange={(e) => setForm({ ...form, highlightsText: e.target.value })}
                  placeholder="Mini Quesadillas, Avo Toasties, Fresh Fruit Skewers"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                />
              </div>

              <MediaGalleryPicker
                value={form.mediaItems}
                onChange={(mediaItems) => setForm({ ...form, mediaItems, imageUrl: mediaItems.find((media) => media.type === 'image')?.url || '' })}
              />

              <button
                type="button"
                onClick={() => setForm({ ...form, isActive: !form.isActive })}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                  form.isActive
                    ? 'bg-black text-white border-black'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`}
              >
                <span>Active on Public Catalogue</span>
                {form.isActive && <Check className="w-4 h-4" />}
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
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Package'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
