import React, { useState } from 'react';
import { 
  MapPin, 
  Phone, 
  Mail, 
  Clock, 
  Wifi, 
  Send, 
  CheckCircle2, 
  MessageSquare,
  Navigation
} from 'lucide-react';
import { BRAND_PROFILE } from '../data/cafeData';
import { ZebraHeaderBorder, ZebraDivider } from './ZebraBorder';
import { submitContactMessage } from '../firebase';

export const ContactSection: React.FC = () => {
  const [msgForm, setMsgForm] = useState({
    name: '',
    email: '',
    subject: 'General Enquiry',
    message: ''
  });

  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleMsgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSending(true);
    try {
      await submitContactMessage(msgForm);
      setSent(true);
    } catch (err) {
      setErrorMsg(
        err instanceof Error && !err.message.startsWith('{')
          ? err.message
          : 'Could not send your message right now. Please try again.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="py-10 bg-zinc-50 text-zinc-900 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Banner */}
        <div className="relative rounded-2xl bg-white border border-zinc-200 p-6 sm:p-10 mb-10 shadow-sm overflow-hidden">
          <ZebraHeaderBorder height="16px" className="rounded-t-lg mb-6" />

          <div className="max-w-3xl space-y-4">
            <span className="text-zinc-900 font-mono text-xs uppercase tracking-widest font-black flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-zinc-900" />
              LOCATION & OPERATING HOURS
            </span>
            <h1 className="font-serif text-3xl sm:text-5xl font-extrabold text-zinc-900">
              Contact Life Café
            </h1>
            <p className="text-zinc-600 text-sm sm:text-base leading-relaxed font-sans">
              We are located in the main atrium at New Life Church. Come in for your morning coffee, work remotely with free Wi-Fi, or connect with our team.
            </p>
          </div>

          <ZebraHeaderBorder height="16px" className="rounded-b-lg mt-6" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          
          {/* Left Column: Opening Hours & Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Opening Hours Card */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-zinc-900 font-bold text-sm border-b border-zinc-100 pb-3">
                <Clock className="w-5 h-5 text-zinc-900" />
                <span>Operating Hours</span>
              </div>

              <div className="space-y-3 text-xs sm:text-sm">
                {BRAND_PROFILE.openingHours.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between py-1 border-b border-zinc-100 last:border-0">
                    <span className="text-zinc-600 font-medium font-sans">{item.day}</span>
                    <span className="text-zinc-900 font-mono font-bold">{item.hours}</span>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-700 flex items-center gap-2">
                <Wifi className="w-4 h-4 text-zinc-900 shrink-0" />
                <div>
                  <span className="text-zinc-900 font-bold block">Free Guest Wi-Fi Available</span>
                  <span className="font-sans">Network: <strong className="text-zinc-900 font-mono">{BRAND_PROFILE.wifiName}</strong></span>
                </div>
              </div>
            </div>

            {/* Direct Contact Card */}
            <div className="p-6 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-4">
              <h3 className="font-serif text-lg font-bold text-zinc-900">Get In Touch</h3>

              <div className="space-y-3 text-xs sm:text-sm font-sans">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-zinc-900 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-zinc-900 block">{BRAND_PROFILE.location}</strong>
                    <span className="text-zinc-600">{BRAND_PROFILE.address}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-zinc-900 shrink-0" />
                  <div>
                    <span className="text-zinc-500 block text-[11px]">Phone</span>
                    <a href={`tel:${BRAND_PROFILE.phone}`} className="text-zinc-900 font-bold hover:underline">
                      {BRAND_PROFILE.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <MessageSquare className="w-5 h-5 text-zinc-900 shrink-0" />
                  <div>
                    <span className="text-zinc-500 block text-[11px]">WhatsApp</span>
                    <a href={`https://wa.me/${BRAND_PROFILE.whatsapp.replace(/[^0-9]/g, '')}`} target="_blank" rel="noreferrer" className="text-zinc-900 font-bold hover:underline">
                      {BRAND_PROFILE.whatsapp}
                    </a>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Mail className="w-5 h-5 text-zinc-900 shrink-0" />
                  <div>
                    <span className="text-zinc-500 block text-[11px]">Email</span>
                    <a href={`mailto:${BRAND_PROFILE.email}`} className="text-zinc-900 font-medium hover:underline">
                      {BRAND_PROFILE.email}
                    </a>
                  </div>
                </div>
              </div>

              <a
                href={`https://maps.google.com/?q=${encodeURIComponent('New Life Church')}`}
                target="_blank"
                rel="noreferrer"
                className="w-full mt-2 py-3 rounded-xl bg-black text-white font-extrabold text-xs flex items-center justify-center gap-2 hover:bg-zinc-800 transition-all shadow-xs"
              >
                <Navigation className="w-4 h-4" />
                Open Directions in Google Maps
              </a>
            </div>

          </div>

          {/* Right Column: Contact Message Form */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-2xl bg-white border border-zinc-200 shadow-sm space-y-6">
              <div>
                <h3 className="font-serif text-xl font-bold text-zinc-900">Send Us A Message</h3>
                <p className="text-xs text-zinc-600 mt-1 font-sans">
                  Have a question about our menu, function availability, or church location? Drop us a line!
                </p>
              </div>

              {sent ? (
                <div className="py-12 text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h4 className="text-lg font-bold text-zinc-900">Message Sent!</h4>
                  <p className="text-xs text-zinc-600 font-sans">
                    Thank you for reaching out to Life Café. We will reply to your email shortly.
                  </p>
                  <button
                    onClick={() => setSent(false)}
                    className="mt-4 px-4 py-2 rounded-xl bg-black text-white font-extrabold text-xs hover:bg-zinc-800"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleMsgSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="John Doe"
                        value={msgForm.name}
                        onChange={e => setMsgForm({ ...msgForm, name: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-zinc-800 mb-1">Email Address *</label>
                      <input
                        type="email"
                        required
                        placeholder="john@example.com"
                        value={msgForm.email}
                        onChange={e => setMsgForm({ ...msgForm, email: e.target.value })}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-800 mb-1">Subject</label>
                    <select
                      value={msgForm.subject}
                      onChange={e => setMsgForm({ ...msgForm, subject: e.target.value })}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-zinc-900 text-sm focus:outline-none focus:border-zinc-900"
                    >
                      <option>General Enquiry</option>
                      <option>Table Reservation</option>
                      <option>Function & Catering</option>
                      <option>Coffee & Menu Questions</option>
                      <option>Feedback</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-zinc-800 mb-1">Message *</label>
                    <textarea
                      rows={5}
                      required
                      placeholder="How can we help you today?..."
                      value={msgForm.message}
                      onChange={e => setMsgForm({ ...msgForm, message: e.target.value })}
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
                    disabled={sending}
                    className="w-full py-3.5 rounded-xl bg-black text-white font-extrabold text-sm hover:bg-zinc-800 disabled:opacity-60 transition-all flex items-center justify-center gap-2 shadow-md"
                  >
                    <Send className="w-4 h-4" />
                    {sending ? 'Sending Message...' : 'Send Message'}
                  </button>
                </form>
              )}
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
