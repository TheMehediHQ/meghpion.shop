import React, { useEffect, useState } from 'react';
import { createStaffApi, deleteStaffApi, fetchStaffApi, resetStaffPasswordApi } from '../../lib/api';
import { PlusIcon, TrashIcon } from './icons';
import { AdminModal } from './AdminModal';
import { ConfirmDialog } from './ConfirmDialog';

interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'employee' | 'moderator';
  createdAt?: string;
}

interface EmployeesViewProps {
  currentUserId?: string;
}

export function EmployeesView({ currentUserId }: EmployeesViewProps) {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetTarget, setResetTarget] = useState<StaffMember | null>(null);
  const [resetPasswordVal, setResetPasswordVal] = useState('');
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
  const [deletingStaff, setDeletingStaff] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'employee' | 'moderator' | 'admin'>('employee');

  const loadStaff = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchStaffApi();
      setStaff(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load team members');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStaff();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setModalError(null);
    try {
      const cleanPhone = phone.replace(/[\s-]/g, '').trim();
      const created = await createStaffApi({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: cleanPhone,
        password,
        role,
      });
      setStaff((prev) => [created, ...prev]);
      setIsModalOpen(false);
      setName('');
      setEmail('');
      setPhone('');
      setPassword('');
      setRole('employee');
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Failed to create staff member');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeletingStaff(true);
    setError(null);
    try {
      await deleteStaffApi(deleteTarget.id);
      setStaff((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to remove staff member');
      setDeleteTarget(null);
    } finally {
      setDeletingStaff(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-espresso">Team & Employees</h2>
          <p className="text-xs text-clay mt-0.5">
            Manage Meghpeon staff accounts and role-based permissions (Admin only)
          </p>
        </div>
        <button
          onClick={() => {
            setModalError(null);
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-ink hover:bg-burgundy-dark text-parchment border border-gold-500/40 rounded-[3px] text-xs font-semibold shadow-sm transition-colors"
        >
          <PlusIcon /> Add Employee / Staff
        </button>
      </div>

      {error && (
        <div className="p-3 text-xs rounded-[3px] bg-crimson-50 border border-crimson-300 text-crimson-700">
          {error}
        </div>
      )}

      {/* Mobile Staff Cards */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="rounded-[4px] border border-parchment-line bg-parchment-light p-6 text-center text-xs text-clay">
            Loading staff directory...
          </div>
        ) : staff.length === 0 ? (
          <div className="rounded-[4px] border border-parchment-line bg-parchment-light p-6 text-center text-xs text-clay">
            No staff accounts found.
          </div>
        ) : (
          staff.map((member) => (
            <div
              key={member.id}
              className="rounded-[4px] border border-parchment-line bg-parchment-light p-4 shadow-sm space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 shrink-0 rounded-full bg-ink text-gold-200 font-display font-bold flex items-center justify-center text-xs border border-gold-500/30">
                    {member.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-espresso truncate">{member.name}</p>
                    <p className="text-[11px] text-clay truncate">{member.email}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border ${
                    member.role === 'admin'
                      ? 'bg-burgundy text-gold-200 border-gold-500/40'
                      : 'bg-gold-100 text-gold-800 border-gold-400/50'
                  }`}
                >
                  {member.role}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-parchment-line/70 pt-2.5">
                <a href={`tel:${member.phone}`} className="text-[11px] font-medium text-espresso">
                  📞 {member.phone}
                </a>
                {member.id === currentUserId ? (
                  <span className="text-[10px] text-clay italic">Current Session</span>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget(member);
                        setResetPasswordVal('');
                        setError(null);
                      }}
                      className="px-2.5 py-1.5 rounded-[3px] border border-parchment-border bg-parchment-50 text-espresso text-[11px] font-medium"
                    >
                      Reset Password
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(member)}
                      title="Remove Staff"
                      className="p-2 rounded-[3px] border border-crimson-200 bg-crimson-50 text-crimson-700"
                    >
                      <TrashIcon />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Staff Table */}
      <div className="hidden md:block bg-parchment-light border border-parchment-line rounded-[4px] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-parchment-deep/70 text-espresso border-b border-parchment-line uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Staff Member</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Permissions</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-parchment-line/70">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-clay">
                    Loading staff directory...
                  </td>
                </tr>
              ) : staff.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-clay">
                    No staff accounts found.
                  </td>
                </tr>
              ) : (
                staff.map((member) => (
                  <tr key={member.id} className="hover:bg-parchment-deep/30 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-ink text-gold-200 font-display font-bold flex items-center justify-center text-xs border border-gold-500/30">
                          {member.name.charAt(0)}
                        </div>
                        <div className="font-semibold text-espresso">{member.name}</div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-espresso">{member.email}</div>
                      <div className="text-[10px] text-clay">{member.phone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-[2px] text-[10px] font-bold uppercase tracking-wider border ${
                          member.role === 'admin'
                            ? 'bg-burgundy text-gold-200 border-gold-500/40'
                            : 'bg-gold-100 text-gold-800 border-gold-400/50'
                        }`}
                      >
                        {member.role}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-clay">
                      {member.role === 'admin'
                        ? 'Full Access (Products, Orders, Team, Settings)'
                        : 'Orders & Stock Management (No Delete / Settings)'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {member.id === currentUserId ? (
                        <span className="text-[10px] text-clay italic">Current Session</span>
                      ) : (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => {
                              setResetTarget(member);
                              setResetPasswordVal('');
                              setError(null);
                            }}
                            className="px-2.5 py-1 rounded-[3px] border border-parchment-border bg-parchment-50 hover:bg-parchment-deep text-espresso text-[11px] font-medium transition-colors"
                          >
                            Reset Password
                          </button>
                          <button
                            onClick={() => setDeleteTarget(member)}
                            title="Remove Staff"
                            className="p-1.5 rounded-[3px] hover:bg-crimson-50 text-clay hover:text-crimson-700 transition-colors"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {resetSuccessMsg && (
        <div className="p-3 text-xs rounded-[3px] bg-gold-50 border border-gold-500/50 text-espresso">
          {resetSuccessMsg}
        </div>
      )}

      <AdminModal
        isOpen={Boolean(resetTarget)}
        onClose={() => setResetTarget(null)}
        title="Reset Staff Password"
        subtitle={resetTarget ? `${resetTarget.name} (${resetTarget.email})` : undefined}
        maxWidthClass="max-w-sm"
      >
        {resetTarget && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setSubmitting(true);
              setError(null);
              try {
                await resetStaffPasswordApi(resetTarget.id, resetPasswordVal);
                setResetSuccessMsg(`Password updated for ${resetTarget.name} (${resetTarget.email})`);
                setResetTarget(null);
                setResetPasswordVal('');
                setTimeout(() => setResetSuccessMsg(null), 4000);
              } catch (err: unknown) {
                setError(err instanceof Error ? err.message : 'Failed to reset password');
              } finally {
                setSubmitting(false);
              }
            }}
            className="space-y-4 text-xs"
          >
            <div className="space-y-1">
              <label className="block font-semibold text-espresso">New Password (Min 6 chars) *</label>
              <input
                type="password"
                required
                minLength={6}
                value={resetPasswordVal}
                onChange={(e) => setResetPasswordVal(e.target.value)}
                placeholder="Enter new password..."
                className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-parchment-line">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 text-clay hover:text-espresso rounded-[3px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 bg-ink hover:bg-burgundy-dark text-parchment border border-gold-500/40 rounded-[3px] font-semibold disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Update Password'}
              </button>
            </div>
          </form>
        )}
      </AdminModal>

      <AdminModal
        isOpen={isModalOpen}
        onClose={() => {
          setModalError(null);
          setIsModalOpen(false);
        }}
        title="Add Staff Account"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          {modalError && (
            <div className="p-3 text-xs rounded-[3px] bg-crimson-50 border border-crimson-300 text-crimson-700">
              {modalError}
            </div>
          )}

          <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div className="space-y-1">
                <label className="block font-semibold text-espresso">Full Name *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rafiqul Islam"
                  className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-espresso">Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@meghpiyon.com"
                  className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
                />
              </div>

              <div className="space-y-1">
                <label className="block font-semibold text-espresso">Phone (BD) *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block font-semibold text-espresso">Role *</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as 'employee' | 'moderator' | 'admin')}
                    className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
                  >
                    <option value="employee">Employee</option>
                    <option value="moderator">Moderator</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block font-semibold text-espresso">Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 6 chars"
                    className="w-full px-3 py-2 bg-parchment-50 border border-parchment-border rounded-[3px] text-espresso focus:outline-none focus:border-gold-600"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-parchment-line">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-clay hover:text-espresso rounded-[3px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-ink hover:bg-burgundy-dark text-parchment border border-gold-500/40 rounded-[3px] font-semibold disabled:opacity-60"
                >
                  {submitting ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
        </div>
      </AdminModal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Staff Member"
        description={`Remove "${deleteTarget?.name || ''}" (${deleteTarget?.role || ''}) from the Admin & Staff team? They will lose portal access immediately.`}
        confirmLabel="Remove Staff"
        tone="danger"
        busy={deletingStaff}
      />
    </div>
  );
}
