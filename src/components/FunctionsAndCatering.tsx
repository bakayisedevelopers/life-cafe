import React, { useEffect, useMemo, useState } from 'react';
import { 
  Calendar, 
  Users, 
  Clock, 
  CheckCircle2, 
  Send, 
  Sparkles, 
  Coffee, 
  Utensils, 
  Wifi,
  PhoneCall
} from 'lucide-react';
import { BRAND_PROFILE } from '../data/cafeData';
import { ZebraHeaderBorder, ZebraDivider } from './ZebraBorder';
import { fetchLiveServiceCatalogues, LiveServiceCatalogue, submitFunctionBooking } from '../firebase';
import { CateringOption } from '../types';

export const FunctionsAndCatering: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    time: '10:00',
    guests: 10,
    eventType: 'Business Meeting',
    notes: '',
    selectedPlatters: [] as string[]
  });

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [liveServices, setLiveServices] = useState<LiveServiceCatalogue[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchLiveServiceCatalogues()
      .then((services) => {
        if (active) {
          setLiveServices(services);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const allCateringPackages: CateringOption[] = useMemo(() => {
    return liveServices
      .filter((s) => s.serviceType === 'catering' || s.serviceType === 'coffee_bar')
      .map((s) => ({
        id: s.id,
        name: s.title,
        serves: s.serves || 'Custom group size',
        pricePerPerson: s.price,
        description: s.description,
        popularItems: s.highlights.length > 0 ? s.highlights : ['Custom Café Service'],
      }));
  }, [liveServices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await submitFunctionBooking(formData);
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not submit your function request right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const togglePlatter = (id: string) => {
    setFormData(prev => {
      const exists = prev.selectedPlatters.includes(id);
      if (exists) {
        return { ...prev, selectedPlatters: prev.selectedPlatters.filter(p => p !== id) };
      }
      return { ...prev, selectedPlatters: [...prev.selectedPlatters, id] };
    });
  };

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Hero Banner with Zebra Accent */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 shadow-sm overflow-hidden">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="max-w-3xl space-y-4">
            <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-zinc-900" />
              MEETINGS, EVENTS & CATERING
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
              Host Your Function & <br />
              <span className="text-zinc-900 underline decoration-zinc-900 decoration-2">Order Custom Catering</span>
            </h1>
            <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
              Whether you are hosting a business meeting, small group gathering, team breakfast, birthday celebration, or church event, Life Café provides warm hospitality, dedicated seating nooks, and fresh catering platters.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-zinc-200 mt-6">
            <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center gap-2">
              <Wifi className="w-4 h-4 text-zinc-900 shrink-0" />
              <span className="text-xs font-bold text-zinc-800">Free High-Speed Wi-Fi</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center gap-2">
              <Users className="w-4 h-4 text-zinc-900 shrink-0" />
              <span className="text-xs font-bold text-zinc-800">Up to 60 Guests Space</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center gap-2">
              <Coffee className="w-4 h-4 text-zinc-900 shrink-0" />
              <span className="text-xs font-bold text-zinc-800">Barista Coffee Bar</span>
            </div>
            <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 flex items-center gap-2">
              <Utensils className="w-4 h-4 text-zinc-900 shrink-0" />
              <span className="text-xs font-bold text-zinc-800">Custom Platter Menu</span>
            </div>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Catering Packages Section */}
        <div className="mb-12">
          <h2 className="font-serif text-2xl font-bold text-zinc-900 mb-2">
            Signature Catering Platters
          </h2>
          <p className="text-xs text-zinc-600 mb-6 font-sans">
            Select packages to add to your function booking form below.
          </p>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 rounded-2xl bg-white border border-zinc-200 animate-pulse"
                />
              ))}
            </div>
          ) : allCateringPackages.length === 0 ? (
            <div className="p-8 rounded-2xl bg-white border border-zinc-200 text-center">
              <p className="text-sm font-bold text-zinc-900">No active catering packages published yet</p>
              <p className="text-xs text-zinc-600 mt-1">
                Submit a custom request below and our team will tailor a catering quote for your group.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {allCateringPackages.map((pkg) => {
                const isSelected = formData.selectedPlatters.includes(pkg.id);
                return (
                  <div
                    key={pkg.id}
                    onClick={() => togglePlatter(pkg.id)}
                    className={`p-6 rounded-2xl bg-white border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected 
                        ? 'border-black bg-zinc-50 ring-2 ring-black shadow-md' 
                        : 'border-zinc-200 hover:border-zinc-400 shadow-sm'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-mono text-zinc-900 uppercase font-black">
                          {pkg.serves}
                        </span>
                        {isSelected && (
                          <span className="px-2 py-0.5 rounded-full bg-black text-white font-black text-[10px]">
                            Selected
                          </span>
                        )}
                      </div>

                      <h3 className="text-lg font-bold text-zinc-900 mb-2">{pkg.name}</h3>
                      <p className="text-xs text-zinc-600 mb-4 leading-relaxed font-sans">{pkg.description}</p>

                      <div className="space-y-1">
                        <p className="text-[10px] font-mono uppercase text-zinc-500 font-bold">Includes:</p>
                        {pkg.popularItems.map((item, idx) => (
                          <div key={idx} className="flex items-center gap-1.5 text-xs text-zinc-700 font-sans">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-zinc-500 font-mono">Est. Price</span>
                        <p className="text-base font-black text-zinc-900">R{pkg.pricePerPerson} / person</p>
                      </div>

                      <button className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                        isSelected ? 'bg-black text-white' : 'bg-zinc-100 text-zinc-800 border border-zinc-200'
                      }`}>
                        {isSelected ? 'Remove' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <ZebraDivider label="BOOK A FUNCTION OR INQUIRE" />

        {/* Function Booking Form */}
        <div className="max-w-3xl mx-auto rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 shadow-sm">
          {submitted ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-800 font-black flex items-center justify-center mx-auto border border-emerald-300">
                <CheckCircle2 className="w-8 h-8 text-emerald-700" />
              </div>
              <h3 className="font-serif text-2xl font-bold text-zinc-900">Function Request Received!</h3>
              <p className="text-sm text-zinc-600 max-w-md mx-auto leading-relaxed font-sans">
                Thank you, <strong className="text-zinc-900 underline">{formData.name}</strong>! Our events manager David will review your request for <strong className="text-zinc-900">{formData.date || 'your requested date'}</strong> and call you back shortly.
              </p>
              <div className="p-4 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-700 max-w-sm mx-auto">
                Need instant assistance? Call us directly: <br />
                <a href={`tel:${BRAND_PROFILE.phone}`} className="text-zinc-900 font-bold hover:underline">
                  {BRAND_PROFILE.phone}
                </a>
              </div>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-4 px-6 py-2.5 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800"
              >
                Submit Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-zinc-900">Function & Catering Reservation</h3>
                <p className="text-xs text-zinc-600 mt-1 font-sans">
                  Fill in your event details and our team will get in touch with seating availability and catering options.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Your Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sarah Jenkins"
                    value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="sarah@example.com"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Phone / WhatsApp Number *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+27 82 123 4567"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Event Type</label>
                  <select
                    value={formData.eventType}
                    onChange={e => setFormData({ ...formData, eventType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  >
                    <option>Business Meeting</option>
                    <option>Small Group / Fellowship</option>
                    <option>Birthday / Celebration</option>
                    <option>Corporate Catering</option>
                    <option>Church Community Event</option>
                    <option>Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Requested Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={e => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Estimated Guests: {formData.guests}</label>
                  <input
                    type="range"
                    min="2"
                    max="60"
                    value={formData.guests}
                    onChange={e => setFormData({ ...formData, guests: parseInt(e.target.value) })}
                    className="w-full accent-black"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-500">
                    <span>2 guests</span>
                    <span>30 guests</span>
                    <span>60 guests</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">Special Requirements / Dietary Notes</label>
                <textarea
                  rows={3}
                  placeholder="Mention coffee requirements, preferred seating area, dietary needs, or audio setup..."
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-black text-white font-extrabold text-sm hover:bg-zinc-800 disabled:opacity-60 transition-all shadow-md flex items-center justify-center gap-2"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting Request...' : 'Submit Function Request'}
              </button>
            </form>
          )}
        </div>

      </div>
    </section>
  );
};
