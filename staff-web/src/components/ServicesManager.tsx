import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  createServiceCatalogue,
  deleteServiceCatalogue,
  updateServiceCatalogue,
} from '../firebase';
import type { ServiceCatalogueRecord, ServiceType } from '../types';
import { MediaGalleryPicker } from './MediaGalleryPicker';
import type { CafeMediaItem } from '../types';

interface ServicesManagerProps {
  services: ServiceCatalogueRecord[];
  onRefresh: () => Promise<void>;
  onSeedStarter: () => Promise<void>;
}

const SERVICE_TYPES: { id: ServiceType | 'all'; label: string }[] = [
  { id: 'all', label: 'All Services' },
  { id: 'catering', label: 'Catering Platters' },
  { id: 'venue', label: 'Venue Hire' },
  { id: 'coffee_bar', label: 'Mobile Coffee Bar' },
  { id: 'events', label: 'Community Events' },
];

interface ServiceFormState {
  title: string;
  serviceType: ServiceType;
  price: string;
  priceUnit: string;
  serves: string;
  description: string;
  imageUrl: string;
  mediaItems: CafeMediaItem[];
  highlightsText: string;
  isActive: boolean;
}

const emptyForm = (): ServiceFormState => ({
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

export const ServicesManager: React.FC<ServicesManagerProps> = ({
  services,
  onRefresh,
  onSeedStarter,
}) => {
  const [typeFilter, setTypeFilter] = useState<ServiceType | 'all'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceCatalogueRecord | null>(null);
  const [form, setForm] = useState<ServiceFormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return services;
    return services.filter((s) => s.serviceType === typeFilter);
  }, [services, typeFilter]);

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
      serviceType: svc.serviceType,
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save service catalogue item.');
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
            Firestore Collection · serviceCatalogues
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            Services Catalogues
          </h2>
          <p className="text-xs text-zinc-600 mt-0.5 font-sans">
            Create and manage catering packages, venue spaces, mobile barista bars, and event offerings.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {services.length === 0 && (
            <button
              onClick={onSeedStarter}
              className="px-3.5 py-2.5 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-900 font-bold text-xs border border-zinc-200 flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Seed Starter Services
            </button>
          )}
          <button
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-black hover:bg-zinc-800 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Service Package
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {SERVICE_TYPES.map((st) => (
          <button
            key={st.id}
            onClick={() => setTypeFilter(st.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
              typeFilter === st.id
                ? 'bg-black text-white'
                : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-zinc-300 mx-auto" />
          <h3 className="font-serif text-lg font-bold text-zinc-900">
            No service catalogue entries yet
          </h3>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Add catering platters, venue hire options, or mobile barista services to display on Life Café.
          </p>
          <button
            onClick={openCreate}
            className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold"
          >
            Add First Service
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((svc) => (
            <div
              key={svc.id}
              className={`bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-2xs flex flex-col justify-between ${
                svc.isActive ? '' : 'opacity-70'
              }`}
            >
              <div>
                {svc.imageUrl && (
                  <div className="h-44 bg-zinc-100 relative overflow-hidden">
                    <img
                      src={svc.imageUrl}
                      alt={svc.title}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black text-white font-mono text-[10px] font-bold uppercase">
                      {SERVICE_TYPES.find((t) => t.id === svc.serviceType)?.label || svc.serviceType}
                    </span>
                  </div>
                )}

                <div className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      {!svc.imageUrl && (
                        <span className="text-[10px] font-mono uppercase text-zinc-500 font-bold block mb-1">
                          {SERVICE_TYPES.find((t) => t.id === svc.serviceType)?.label ||
                            svc.serviceType}
                        </span>
                      )}
                      <h3 className="font-serif text-lg font-bold text-zinc-900">{svc.title}</h3>
                      {svc.serves && (
                        <span className="text-[11px] font-mono text-zinc-500">{svc.serves}</span>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-lg font-black text-zinc-900">
                        {svc.price > 0 ? `R${svc.price}` : 'Custom'}
                      </span>
                      {svc.priceUnit && (
                        <span className="text-[11px] text-zinc-500 block">{svc.priceUnit}</span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-zinc-600 leading-relaxed font-sans">
                    {svc.description}
                  </p>

                  {svc.highlights.length > 0 && (
                    <div className="space-y-1 pt-1">
                      {svc.highlights.map((h) => (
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
                  onClick={() => handleToggle(svc)}
                  className="text-xs font-bold text-zinc-700 hover:text-black flex items-center gap-1"
                >
                  {svc.isActive ? (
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
                    onClick={() => openEdit(svc)}
                    className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={async () => {
                      await deleteServiceCatalogue(svc.id);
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
                {editing ? `Edit ${editing.title}` : 'Add Service Package'}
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
                    Service / Package Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Business & Networking Lunch Board"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Service Category *
                  </label>
                  <select
                    value={form.serviceType}
                    onChange={(e) =>
                      setForm({ ...form, serviceType: e.target.value as ServiceType })
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    <option value="catering">Catering Platters</option>
                    <option value="venue">Venue Hire</option>
                    <option value="coffee_bar">Mobile Coffee Bar</option>
                    <option value="events">Community Events</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Serves / Capacity
                  </label>
                  <input
                    type="text"
                    value={form.serves}
                    onChange={(e) => setForm({ ...form, serves: e.target.value })}
                    placeholder="e.g. 10 - 15 people"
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
                    placeholder="e.g. per person, half-day"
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
                  placeholder="Assorted Tramezzinis, Barista Coffee, Free Wi-Fi"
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
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Service'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
