import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Bell,
  Check,
  Clock3,
  Edit3,
  ExternalLink,
  LogOut,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { getCafeOpenOverride, setCafeOpenOverride, signOutStaff, updateStaffProfileName, type CafeOpenOverride } from '../firebase';

interface ProfilePageProps {
  user: User;
  roleLabel: string;
  loadingData: boolean;
  onRefresh: () => Promise<void>;
  onProfileUpdated: () => Promise<void>;
}

const APP_VERSION = '1.0.0';
const NOTIFY_PREF_KEY = 'life_cafe_staff_notify_badge';
const COMPACT_PREF_KEY = 'life_cafe_staff_compact_view';

export const ProfilePage: React.FC<ProfilePageProps> = ({
  user,
  roleLabel,
  loadingData,
  onRefresh,
  onProfileUpdated,
}) => {
  const [notifyInquiries, setNotifyInquiries] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(NOTIFY_PREF_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [compactLayout, setCompactLayout] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COMPACT_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState(user.displayName || '');
  const [savingName, setSavingName] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [openOverride, setOpenOverride] = useState<CafeOpenOverride>('auto');
  const [savingOpenOverride, setSavingOpenOverride] = useState(false);
  const [openOverrideError, setOpenOverrideError] = useState<string | null>(null);

  useEffect(() => {
    getCafeOpenOverride().then(setOpenOverride).catch((error) => {
      setOpenOverrideError(error instanceof Error ? error.message : 'Unable to load café status.');
    });
  }, []);

  const handleOpenOverrideChange = async (mode: CafeOpenOverride) => {
    setSavingOpenOverride(true);
    setOpenOverrideError(null);
    try {
      await setCafeOpenOverride(mode);
      setOpenOverride(mode);
    } catch (error) {
      setOpenOverrideError(error instanceof Error ? error.message : 'Unable to update café status.');
    } finally {
      setSavingOpenOverride(false);
    }
  };

  const displayName = user.displayName || user.email?.split('@')[0] || 'Staff';
  const initials =
    displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'S';

  const toggleNotify = () => {
    const next = !notifyInquiries;
    setNotifyInquiries(next);
    try {
      localStorage.setItem(NOTIFY_PREF_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const toggleCompact = () => {
    const next = !compactLayout;
    setCompactLayout(next);
    try {
      localStorage.setItem(COMPACT_PREF_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
  };

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileMsg(null);
    setSavingName(true);
    try {
      await updateStaffProfileName(nameDraft);
      await onProfileUpdated();
      setEditingName(false);
      setProfileMsg('Profile name updated.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to update profile name.'
      );
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <p className="text-xs font-mono text-zinc-500">Account & Preferences</p>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
          Profile
        </h1>
      </div>

      {/* Logged-in Staff Profile Card */}
      <div className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-black text-white font-serif text-xl font-bold flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-xl font-bold text-zinc-900 truncate">
                {displayName}
              </h2>
              <p className="text-xs text-zinc-600 truncate">{user.email}</p>
              <div className="flex items-center gap-2 text-[11px] font-mono text-zinc-500 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Shield className="w-3 h-3" /> {roleLabel}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">UID: {user.uid}</span>
              </div>
            </div>
          </div>

          {!editingName && (
            <button
              type="button"
              onClick={() => {
                setNameDraft(displayName);
                setProfileError(null);
                setProfileMsg(null);
                setEditingName(true);
              }}
              aria-label="Edit display name"
              className="p-2 rounded-xl border border-zinc-200 hover:border-zinc-400 text-zinc-700 shrink-0"
            >
              <Edit3 className="w-4 h-4" />
            </button>
          )}
        </div>

        {editingName && (
          <form
            onSubmit={handleSaveName}
            className="pt-3 border-t border-zinc-100 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              required
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Your display name"
              className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={savingName}
                className="px-4 py-2 rounded-xl bg-black text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{savingName ? 'Saving...' : 'Save'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingName(false)}
                className="px-3 py-2 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold flex items-center gap-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            </div>
          </form>
        )}

        {profileMsg && (
          <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {profileMsg}
          </p>
        )}
        {profileError && (
          <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {profileError}
          </p>
        )}
      </div>

      {/* Settings */}
      <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 overflow-hidden">
        <div className="px-5 py-4 flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-zinc-700" />
          <h3 className="font-serif text-base font-bold text-zinc-900">Settings</h3>
        </div>

        <div className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Clock3 className="w-4 h-4 text-zinc-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-zinc-900">Customer-facing open status</p>
              <p className="text-[11px] text-zinc-500">Automatic hours or force the café open or closed.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            {([
              ['auto', 'Automatic'],
              ['open', 'Force Open'],
              ['closed', 'Force Closed'],
            ] as const).map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                disabled={savingOpenOverride}
                onClick={() => handleOpenOverrideChange(mode)}
                aria-pressed={openOverride === mode}
                className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors disabled:opacity-50 ${openOverride === mode ? 'bg-black text-white border-black' : 'bg-white text-zinc-700 border-zinc-200 hover:border-zinc-400'}`}
              >
                {label}
              </button>
            ))}
          </div>
          {openOverrideError && <p className="w-full text-xs text-red-700">{openOverrideError}</p>}
        </div>

        <button
          type="button"
          onClick={toggleNotify}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors min-h-[56px]"
        >
          <div className="flex items-center gap-3">
            <Bell className="w-4 h-4 text-zinc-500 shrink-0" />
            <div>
              <p className="text-xs font-bold text-zinc-900">Notification Badge</p>
              <p className="text-[11px] text-zinc-500">
                Show unread orders, bookings, and access request counts in the top bar
              </p>
            </div>
          </div>
          <span
            className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              notifyInquiries ? 'bg-black justify-end' : 'bg-zinc-200 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </span>
        </button>

        <button
          type="button"
          onClick={toggleCompact}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors min-h-[56px]"
        >
          <div>
            <p className="text-xs font-bold text-zinc-900">Compact List Density</p>
            <p className="text-[11px] text-zinc-500">
              Use tighter spacing on catalogue lists and activity views
            </p>
          </div>
          <span
            className={`w-10 h-6 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
              compactLayout ? 'bg-black justify-end' : 'bg-zinc-200 justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onRefresh()}
          disabled={loadingData}
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors min-h-[56px] disabled:opacity-60"
        >
          <div>
            <p className="text-xs font-bold text-zinc-900">Sync Firestore Data</p>
            <p className="text-[11px] text-zinc-500">
              Refresh menus, drinks, catering, venues, staff, and inbox records
            </p>
          </div>
          <RefreshCw
            className={`w-4 h-4 text-zinc-600 shrink-0 ${loadingData ? 'animate-spin' : ''}`}
          />
        </button>

        <a
          href="https://life-cafe-life.web.app"
          target="_blank"
          rel="noreferrer"
          className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-zinc-50 transition-colors min-h-[56px]"
        >
          <div>
            <p className="text-xs font-bold text-zinc-900">Open Public Life Café Site</p>
            <p className="text-[11px] text-zinc-500">Preview live customer storefront</p>
          </div>
          <ExternalLink className="w-4 h-4 text-zinc-600 shrink-0" />
        </a>
      </div>

      {/* Logout Button */}
      <button
        type="button"
        onClick={() => signOutStaff()}
        className="w-full py-3.5 px-5 rounded-2xl bg-black hover:bg-zinc-800 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors min-h-[48px]"
      >
        <LogOut className="w-4 h-4" />
        <span>Log Out</span>
      </button>

      {/* App Version at bottom of Profile page */}
      <div className="pt-2 pb-4 text-center">
        <p className="text-[11px] font-mono text-zinc-400">
          Life Café Staff Studio · Version {APP_VERSION}
        </p>
      </div>
    </div>
  );
};
