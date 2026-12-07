import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Clock, MapPin, Users, CheckCircle2, ChevronRight } from 'lucide-react';
import { CommunityEvent } from '../types';
import { ZebraHeaderBorder } from './ZebraBorder';
import { fetchLiveServiceCatalogues, LiveServiceCatalogue, submitEventRsvp } from '../firebase';

export const EventsSection: React.FC = () => {
  const [selectedEvent, setSelectedEvent] = useState<CommunityEvent | null>(null);
  const [rsvpName, setRsvpName] = useState('');
  const [rsvpSuccess, setRsvpSuccess] = useState(false);
  const [rsvpSubmitting, setRsvpSubmitting] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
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

  const allEvents: CommunityEvent[] = useMemo(() => {
    return liveServices
      .filter((s) => s.serviceType === 'events')
      .map((s) => ({
        id: s.id,
        title: s.title,
        date: s.serves || 'Upcoming Date',
        time: s.price > 0 ? `R${s.price} ${s.priceUnit || ''}`.trim() : s.priceUnit || 'Open Gathering',
        category: 'Social',
        description: s.description,
        location: s.highlights[0] || 'Life Café Main Atrium',
        image: s.imageUrl || '',
      }));
  }, [liveServices]);

  const handleRsvpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setRsvpError(null);
    setRsvpSubmitting(true);
    try {
      await submitEventRsvp({
        eventId: selectedEvent.id,
        eventTitle: selectedEvent.title,
        eventDate: selectedEvent.date,
        eventTime: selectedEvent.time,
        attendeeName: rsvpName,
      });
      setRsvpSuccess(true);
      setTimeout(() => {
        setRsvpSuccess(false);
        setSelectedEvent(null);
        setRsvpName('');
      }, 2000);
    } catch (err) {
      setRsvpError(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not save your RSVP right now. Please try again.'
      );
    } finally {
      setRsvpSubmitting(false);
    }
  };

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Zebra Framed Header */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 shadow-sm overflow-hidden">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="max-w-3xl space-y-4">
            <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <Users className="w-4 h-4 text-zinc-900" />
              COMMUNITY & GATHERINGS
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
              Life Café Events & <br />
              <span className="text-zinc-900 underline decoration-zinc-900 decoration-2">Weekly Gatherings</span>
            </h1>
            <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
              We believe some of life's greatest conversations happen around a table. Join us for business networking mornings, student coffee sessions, small group catchups, and Sunday fellowship.
            </p>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        {/* Events List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-80 rounded-2xl bg-white border border-zinc-200 animate-pulse"
              />
            ))}
          </div>
        ) : allEvents.length === 0 ? (
          <div className="p-12 rounded-2xl bg-white border border-zinc-200 text-center mb-12">
            <Calendar className="w-10 h-10 text-zinc-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-zinc-900">No upcoming events scheduled right now</h3>
            <p className="text-xs text-zinc-600 mt-1">
              Community events added in the staff portal will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            {allEvents.map((evt) => (
              <div
                key={evt.id}
                className="rounded-2xl bg-white border border-zinc-200 hover:border-zinc-400 p-6 transition-all hover:-translate-y-1 shadow-sm flex flex-col justify-between"
              >
                <div>
                  {evt.image && (
                    <div className="relative h-48 rounded-xl overflow-hidden mb-4 bg-zinc-100">
                      <img
                        src={evt.image}
                        alt={evt.title}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-black text-white font-extrabold text-xs">
                        {evt.category}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-4 text-xs text-zinc-900 font-mono font-black mb-2">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-zinc-900" />
                      {evt.date}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-zinc-900" />
                      {evt.time}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-zinc-900 mb-2">{evt.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed mb-4 font-sans">{evt.description}</p>

                  <div className="flex items-center gap-1.5 text-xs text-zinc-700">
                    <MapPin className="w-3.5 h-3.5 text-zinc-900 shrink-0" />
                    <span>{evt.location}</span>
                  </div>
                </div>

                <div className="pt-4 mt-4 border-t border-zinc-100 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-500 font-mono">Everyone Welcome • Free Entry</span>
                  <button
                    onClick={() => setSelectedEvent(evt)}
                    className="px-4 py-2 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 transition-all flex items-center gap-1 shadow-xs"
                  >
                    RSVP Spot
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>

      {/* RSVP Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white border border-zinc-200 p-6 shadow-2xl relative text-zinc-900">
            <ZebraHeaderBorder height="10px" className="mb-4" />

            <h3 className="text-lg font-bold text-zinc-900">RSVP for {selectedEvent.title}</h3>
            <p className="text-xs text-zinc-600 mt-1 font-mono">{selectedEvent.date} @ {selectedEvent.time}</p>

            {rsvpSuccess ? (
              <div className="py-8 text-center space-y-2">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <h4 className="text-base font-bold text-zinc-900">You're on the list!</h4>
                <p className="text-xs text-zinc-600 font-sans">We look forward to seeing you at Life Café.</p>
              </div>
            ) : (
              <form onSubmit={handleRsvpSubmit} className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">Your Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Enter full name"
                    value={rsvpName}
                    onChange={e => setRsvpName(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                  />
                </div>

                {rsvpError && (
                  <p className="text-xs text-red-600 font-medium bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                    {rsvpError}
                  </p>
                )}

                <div className="flex gap-2 justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEvent(null);
                      setRsvpError(null);
                    }}
                    className="px-4 py-2 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold border border-zinc-200"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={rsvpSubmitting}
                    className="px-5 py-2 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800 disabled:opacity-60"
                  >
                    {rsvpSubmitting ? 'Saving...' : 'Confirm RSVP'}
                  </button>
                </div>
              </form>
            )}

            <ZebraHeaderBorder height="10px" className="mt-4" />
          </div>
        </div>
      )}

    </section>
  );
};
