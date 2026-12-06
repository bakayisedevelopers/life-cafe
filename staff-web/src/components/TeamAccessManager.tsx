import React, { useState } from 'react';
import { Check, ShieldCheck, Trash2, UserPlus, X } from 'lucide-react';
import {
  addStaffAccountByUid,
  approveStaffAccessRequest,
  rejectStaffAccessRequest,
  removeStaffAccount,
} from '../firebase';
import type { StaffAccessRequestRecord, StaffAccountRecord } from '../types';

interface TeamAccessManagerProps {
  currentUid: string;
  accounts: StaffAccountRecord[];
  requests: StaffAccessRequestRecord[];
  onRefresh: () => Promise<void>;
}

export const TeamAccessManager: React.FC<TeamAccessManagerProps> = ({
  currentUid,
  accounts,
  requests,
  onRefresh,
}) => {
  const [uid, setUid] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<'admin' | 'owner'>('admin');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      await addStaffAccountByUid({ uid, email, displayName, role });
      setUid('');
      setEmail('');
      setDisplayName('');
      await onRefresh();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to grant staff access.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-500">
          Security & Role-Based Access
        </span>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
          Team & Staff Access
        </h2>
        <p className="text-xs text-zinc-600 mt-0.5 font-sans">
          Approve newly created email accounts or manage staff portal permissions.
        </p>
      </div>

      {/* Pending Access Requests */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-sm text-amber-950 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4" />
            Pending Access Requests ({pendingRequests.length})
          </h3>
          <div className="space-y-2">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="bg-white border border-amber-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="font-bold text-sm text-zinc-900">{req.displayName}</p>
                  <p className="text-xs text-zinc-600">{req.email}</p>
                  <p className="text-[10px] font-mono text-zinc-400 mt-0.5">UID: {req.uid}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await approveStaffAccessRequest(req);
                      await onRefresh();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-black text-white text-xs font-bold flex items-center gap-1 hover:bg-zinc-800"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={async () => {
                      await rejectStaffAccessRequest(req.id);
                      await onRefresh();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 text-xs font-bold flex items-center gap-1 hover:bg-zinc-200"
                  >
                    <X className="w-3.5 h-3.5" />
                    Decline
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Current Authorized Staff */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <h3 className="font-serif text-lg font-bold text-zinc-900">
            Approved Staff Accounts ({accounts.length})
          </h3>
          <div className="divide-y divide-zinc-100">
            {accounts.map((acc) => (
              <div key={acc.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-zinc-900">{acc.displayName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-800 font-mono text-[10px] font-bold uppercase border border-zinc-200">
                      {acc.role === 'owner' ? 'Owner' : 'Staff'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600">{acc.email}</p>
                  <p className="text-[10px] font-mono text-zinc-400">UID: {acc.id}</p>
                </div>

                {acc.id !== currentUid && (
                  <button
                    onClick={async () => {
                      await removeStaffAccount(acc.id);
                      await onRefresh();
                    }}
                    className="p-2 rounded-lg border border-zinc-200 text-zinc-500 hover:text-red-600"
                    aria-label={`Remove ${acc.email}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Grant Staff Access Manually */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-2xl p-5 space-y-4">
          <h3 className="font-serif text-lg font-bold text-zinc-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            Grant Staff Access
          </h3>
          <p className="text-xs text-zinc-600">
            After a team member creates an account with their email, enter their Firebase UID below or approve their pending request.
          </p>

          <form onSubmit={handleAddAccount} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">User UID *</label>
              <input
                type="text"
                required
                value={uid}
                onChange={(e) => setUid(e.target.value)}
                placeholder="Firebase Auth UID"
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@lifecafe.co.za"
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Display Name *</label>
              <input
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-800 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as 'admin' | 'owner')}
                className="w-full px-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
              >
                <option value="admin">Staff</option>
                <option value="owner">Owner</option>
              </select>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-black text-white text-xs font-extrabold hover:bg-zinc-800 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Grant Staff Access'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
