import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  Mail,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { TeamAccessManager } from './TeamAccessManager';
import {
  createStaffMember,
  deleteStaffMember,
  updateStaffMember,
} from '../firebase';
import type {
  StaffAccessRequestRecord,
  StaffAccountRecord,
  ContactMessageRecord,
  EventRsvpRecord,
  FunctionBookingRecord,
  MenuInquiryRecord,
  StaffMemberRecord,
  StaffRole,
} from '../types';

interface PeoplePageProps {
  currentUid: string;
  staffAccounts: StaffAccountRecord[];
  requests: StaffAccessRequestRecord[];
  staffMembers: StaffMemberRecord[];
  inquiries: MenuInquiryRecord[];
  bookings: FunctionBookingRecord[];
  messages: ContactMessageRecord[];
  rsvps: EventRsvpRecord[];
  onRefresh: () => Promise<void>;
}

type PeopleSection = 'access' | 'staff' | 'customers';

const STAFF_ROLES: { id: StaffRole; label: string }[] = [
  { id: 'waiter', label: 'Waiter' },
  { id: 'barista', label: 'Barista' },
  { id: 'chef', label: 'Chef / Kitchen' },
  { id: 'host', label: 'Host' },
  { id: 'manager', label: 'Floor Manager' },
];

interface StaffFormState {
  name: string;
  role: StaffRole;
  phone: string;
  email: string;
  shift: string;
  isActive: boolean;
}

const emptyStaffForm = (): StaffFormState => ({
  name: '',
  role: 'waiter',
  phone: '',
  email: '',
  shift: 'Morning (07:00 - 15:00)',
  isActive: true,
});

interface CustomerSummary {
  key: string;
  name: string;
  phone?: string;
  email?: string;
  ordersCount: number;
  bookingsCount: number;
  messagesCount: number;
  rsvpsCount: number;
  totalInteractions: number;
}

export const PeoplePage: React.FC<PeoplePageProps> = ({
  currentUid,
  staffAccounts,
  requests,
  staffMembers,
  inquiries,
  bookings,
  messages,
  rsvps,
  onRefresh,
}) => {
  const [section, setSection] = useState<PeopleSection>('access');
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  // Staff state
  const [staffSearch, setStaffSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<StaffRole | 'all'>('all');
  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMemberRecord | null>(null);
  const [staffForm, setStaffForm] = useState<StaffFormState>(emptyStaffForm());
  const [savingStaff, setSavingStaff] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [confirmDeleteStaffId, setConfirmDeleteStaffId] = useState<string | null>(null);

  // Customers state
  const [customerSearch, setCustomerSearch] = useState('');

  const filteredStaff = useMemo(() => {
    return staffMembers.filter((member) => {
      if (roleFilter !== 'all' && member.role !== roleFilter) return false;
      if (staffSearch.trim()) {
        const q = staffSearch.toLowerCase();
        return (
          member.name.toLowerCase().includes(q) ||
          member.phone.toLowerCase().includes(q) ||
          member.email.toLowerCase().includes(q) ||
          member.shift.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [staffMembers, roleFilter, staffSearch]);

  const customers = useMemo<CustomerSummary[]>(() => {
    const map = new Map<string, CustomerSummary>();

    const upsert = (
      key: string,
      patch: Partial<CustomerSummary> & { name: string },
      type: 'order' | 'booking' | 'message' | 'rsvp'
    ) => {
      const existing = map.get(key) || {
        key,
        name: patch.name,
        phone: patch.phone,
        email: patch.email,
        ordersCount: 0,
        bookingsCount: 0,
        messagesCount: 0,
        rsvpsCount: 0,
        totalInteractions: 0,
      };
      if (!existing.phone && patch.phone) existing.phone = patch.phone;
      if (!existing.email && patch.email) existing.email = patch.email;
      if (type === 'order') existing.ordersCount += 1;
      if (type === 'booking') existing.bookingsCount += 1;
      if (type === 'message') existing.messagesCount += 1;
      if (type === 'rsvp') existing.rsvpsCount += 1;
      existing.totalInteractions += 1;
      map.set(key, existing);
    };

    for (const inq of inquiries) {
      const key =
        inq.phone.trim().toLowerCase() ||
        `name:${inq.customerName.trim().toLowerCase()}`;
      upsert(key, { name: inq.customerName, phone: inq.phone }, 'order');
    }

    for (const b of bookings) {
      const key =
        b.email.trim().toLowerCase() ||
        b.phone.trim().toLowerCase() ||
        `name:${b.name.trim().toLowerCase()}`;
      upsert(key, { name: b.name, email: b.email, phone: b.phone }, 'booking');
    }

    for (const m of messages) {
      const key =
        m.email.trim().toLowerCase() || `name:${m.name.trim().toLowerCase()}`;
      upsert(key, { name: m.name, email: m.email }, 'message');
    }

    for (const r of rsvps) {
      const key = `name:${r.attendeeName.trim().toLowerCase()}`;
      upsert(key, { name: r.attendeeName }, 'rsvp');
    }

    const list = Array.from(map.values()).sort(
      (a, b) => b.totalInteractions - a.totalInteractions
    );

    if (!customerSearch.trim()) return list;
    const q = customerSearch.toLowerCase();
    return list.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q))
    );
  }, [inquiries, bookings, messages, rsvps, customerSearch]);

  const openCreateStaff = () => {
    setEditingStaff(null);
    setStaffForm(emptyStaffForm());
    setStaffError(null);
    setStaffModalOpen(true);
  };

  const openEditStaff = (member: StaffMemberRecord) => {
    setEditingStaff(member);
    setStaffForm({
      name: member.name,
      role: member.role,
      phone: member.phone,
      email: member.email,
      shift: member.shift,
      isActive: member.isActive,
    });
    setStaffError(null);
    setStaffModalOpen(true);
  };

  const handleSaveStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError(null);
    setSavingStaff(true);
    try {
      if (editingStaff) {
        await updateStaffMember(editingStaff.id, staffForm);
      } else {
        await createStaffMember(staffForm);
      }
      setStaffModalOpen(false);
      await onRefresh();
    } catch (err) {
      setStaffError(
        err instanceof Error ? err.message : 'Failed to save staff member.'
      );
    } finally {
      setSavingStaff(false);
    }
  };

  const tabs: {
    id: PeopleSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'access', label: 'Access', icon: ShieldCheck, badge: pendingCount },
    { id: 'staff', label: 'Staff & Waiters', icon: UserCheck, badge: staffMembers.length },
    { id: 'customers', label: 'Customers', icon: Users, badge: customers.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-zinc-500">Directory & Permissions</p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-zinc-900">
            People
          </h1>
          <p className="text-xs text-zinc-600 mt-0.5">
            Approve staff portal access, configure waiters & café roster, and view customer contacts.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-white border border-zinc-200 rounded-xl self-start overflow-x-auto max-w-full">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors min-h-[38px] ${
                  active
                    ? 'bg-black text-white'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="font-mono tabular-nums text-[10px] opacity-80">
                    ({tab.badge})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {section === 'access' && (
        <TeamAccessManager
          currentUid={currentUid}
          accounts={staffAccounts}
          requests={requests}
          onRefresh={onRefresh}
        />
      )}

      {section === 'staff' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search waiters, baristas, shifts..."
                value={staffSearch}
                onChange={(e) => setStaffSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900 min-h-[40px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 justify-between">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setRoleFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                    roleFilter === 'all'
                      ? 'bg-black text-white'
                      : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                  }`}
                >
                  All Roles
                </button>
                {STAFF_ROLES.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 ${
                      roleFilter === r.id
                        ? 'bg-black text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={openCreateStaff}
                className="px-4 py-2 rounded-xl bg-black hover:bg-zinc-800 text-white text-xs font-extrabold flex items-center gap-1.5 min-h-[40px] shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Staff</span>
              </button>
            </div>
          </div>

          {filteredStaff.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-3">
              <UserCheck className="w-10 h-10 text-zinc-300 mx-auto" />
              <h2 className="font-serif text-lg font-bold text-zinc-900">
                {staffMembers.length === 0 ? 'No staff members added yet' : 'No matching staff'}
              </h2>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Add waiters, baristas, kitchen chefs, and floor hosts to track roles and shift schedules.
              </p>
              {staffMembers.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateStaff}
                  className="px-4 py-2 rounded-xl bg-black text-white text-xs font-extrabold min-h-[44px]"
                >
                  Add First Staff Member
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredStaff.map((member) => {
                const roleName =
                  STAFF_ROLES.find((r) => r.id === member.role)?.label || member.role;
                return (
                  <div
                    key={member.id}
                    className={`bg-white border border-zinc-200 rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                      member.isActive ? '' : 'opacity-70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[11px] font-mono text-zinc-500">
                          {roleName} · {member.isActive ? 'On Roster' : 'Inactive'}
                        </p>
                        <h3 className="font-bold text-base text-zinc-900 truncate mt-0.5">
                          {member.name}
                        </h3>
                        {member.shift && (
                          <p className="text-xs text-zinc-600 mt-1">{member.shift}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditStaff(member)}
                          aria-label={`Edit ${member.name}`}
                          className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-zinc-400 text-zinc-700"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteStaffId === member.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteStaffMember(member.id);
                                setConfirmDeleteStaffId(null);
                                await onRefresh();
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-[11px] font-bold"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteStaffId(null)}
                              className="px-2 py-1.5 rounded-lg bg-zinc-100 text-zinc-700 text-[11px] font-bold"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteStaffId(member.id)}
                            aria-label={`Remove ${member.name}`}
                            className="p-2 rounded-lg bg-white border border-zinc-200 hover:border-red-300 text-zinc-500 hover:text-red-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {(member.phone || member.email) && (
                      <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600">
                        {member.phone && (
                          <span className="flex items-center gap-1 font-mono">
                            <Phone className="w-3.5 h-3.5" />
                            {member.phone}
                          </span>
                        )}
                        {member.email && (
                          <span className="flex items-center gap-1 truncate">
                            <Mail className="w-3.5 h-3.5" />
                            {member.email}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'customers' && (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search customers by name, phone, or email..."
                value={customerSearch}
                onChange={(e) => setCustomerSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900 min-h-[40px]"
              />
            </div>
            <p className="text-xs font-mono tabular-nums text-zinc-500">
              {customers.length} customer{customers.length === 1 ? '' : 's'} from orders & bookings
            </p>
          </div>

          {customers.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-12 text-center space-y-2">
              <Users className="w-10 h-10 text-zinc-300 mx-auto" />
              <h2 className="font-serif text-lg font-bold text-zinc-900">
                No customer activity recorded yet
              </h2>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                Customers automatically appear here whenever someone submits a pre-order, venue/catering booking, message, or event RSVP.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-2xl divide-y divide-zinc-100 overflow-hidden">
              {customers.map((customer) => (
                <div
                  key={customer.key}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <h3 className="font-bold text-sm text-zinc-900 truncate">
                      {customer.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-600 mt-0.5">
                      {customer.phone && (
                        <span className="font-mono flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {customer.phone}
                        </span>
                      )}
                      {customer.email && (
                        <span className="flex items-center gap-1 truncate">
                          <Mail className="w-3 h-3" /> {customer.email}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-zinc-500 shrink-0">
                    {customer.ordersCount > 0 && (
                      <span>{customer.ordersCount} orders</span>
                    )}
                    {customer.bookingsCount > 0 && (
                      <span>{customer.bookingsCount} bookings</span>
                    )}
                    {customer.messagesCount > 0 && (
                      <span>{customer.messagesCount} messages</span>
                    )}
                    {customer.rsvpsCount > 0 && (
                      <span>{customer.rsvpsCount} RSVPs</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Staff Add / Edit Modal */}
      {staffModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setStaffModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white rounded-2xl border border-zinc-200 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b border-zinc-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-serif text-xl font-bold text-zinc-900">
                {editingStaff ? `Edit ${editingStaff.name}` : 'Add Staff Member'}
              </h3>
              <button
                type="button"
                onClick={() => setStaffModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-zinc-100 text-zinc-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveStaff} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={staffForm.name}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, name: e.target.value })
                  }
                  placeholder="e.g. Sipho Mokoena"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Role *
                </label>
                <select
                  value={staffForm.role}
                  onChange={(e) =>
                    setStaffForm({
                      ...staffForm,
                      role: e.target.value as StaffRole,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                >
                  {STAFF_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-800 mb-1">
                  Shift / Schedule
                </label>
                <input
                  type="text"
                  value={staffForm.shift}
                  onChange={(e) =>
                    setStaffForm({ ...staffForm, shift: e.target.value })
                  }
                  placeholder="e.g. Morning (07:00 - 15:00)"
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-sm focus:outline-none focus:border-zinc-900"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={staffForm.phone}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, phone: e.target.value })
                    }
                    placeholder="+27 ..."
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs font-mono focus:outline-none focus:border-zinc-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-800 mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={staffForm.email}
                    onChange={(e) =>
                      setStaffForm({ ...staffForm, email: e.target.value })
                    }
                    placeholder="staff@lifecafe.co.za"
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-50 border border-zinc-200 text-xs focus:outline-none focus:border-zinc-900"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setStaffForm({ ...staffForm, isActive: !staffForm.isActive })
                }
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                  staffForm.isActive
                    ? 'bg-black text-white border-black'
                    : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                }`}
              >
                <span>Active on Roster</span>
                {staffForm.isActive && <Check className="w-4 h-4" />}
              </button>

              {staffError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {staffError}
                </p>
              )}

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setStaffModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-100 text-zinc-700 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingStaff}
                  className="px-5 py-2.5 rounded-xl bg-black text-white text-xs font-extrabold hover:bg-zinc-800 disabled:opacity-60"
                >
                  {savingStaff ? 'Saving...' : editingStaff ? 'Save Changes' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
