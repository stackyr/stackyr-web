import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Users,
  ShieldCheck,
  ShieldOff,
  Search,
  RefreshCw,
  Loader2,
  X,
  Mail,
  Phone,
  MapPin,
  Calendar,
  MessageCircle,
  Package,
  ArrowUpRight,
  UserCheck,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { WaterCard } from '../../components/WaterCard';

const ROLE_FILTERS = ['All', 'Admins', 'Clients'];

const ROLE_BADGE = {
  admin: 'bg-[#ff5a00]/15 text-[#ff8a3d] border-[#ff5a00]/35',
  client: 'bg-[var(--card-2)] text-[var(--muted)] border-[var(--line)]',
};

const ORDER_STATUS_BADGE = {
  Received: 'bg-orange-500/10 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Reviewing: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/25',
  Approved: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/30',
  'In Progress': 'bg-orange-500/15 text-orange-700 dark:text-orange-200 border-orange-500/25',
  Testing: 'bg-violet-500/15 text-violet-700 dark:text-violet-200 border-violet-500/25',
  Delivered: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200 border-emerald-500/25',
  Cancelled: 'bg-rose-500/15 text-rose-700 dark:text-rose-200 border-rose-500/25',
};

export function AdminUsers() {
  const { user: currentUser, refreshProfile } = useAuth();
  const notify = useToast();

  const [users, setUsers] = useState([]);
  const [orderCounts, setOrderCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');

  const [selectedUser, setSelectedUser] = useState(null);
  const [userOrders, setUserOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const [confirmRoleChange, setConfirmRoleChange] = useState(null); // 'admin' | 'client' | null
  const [updatingRole, setUpdatingRole] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadUsers = async (showToast = false) => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setErrorMsg('');
    const tid = showToast ? notify.loading('Refreshing users...') : null;
    try {
      const [profilesRes, ordersRes] = await Promise.all([
        supabase
          .from('user_profiles')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('orders')
          .select('id, user_id'),
      ]);

      if (profilesRes.error) throw profilesRes.error;

      const list = profilesRes.data || [];
      setUsers(list);

      const counts = {};
      (ordersRes.data || []).forEach((o) => {
        if (o.user_id) {
          counts[o.user_id] = (counts[o.user_id] || 0) + 1;
        }
      });
      setOrderCounts(counts);

      if (selectedUser) {
        const refreshed = list.find((u) => u.id === selectedUser.id);
        if (refreshed) setSelectedUser(refreshed);
      }

      if (tid) notify.update(tid, 'success', `Loaded ${list.length} user${list.length === 1 ? '' : 's'}.`);
    } catch (err) {
      const msg = err?.message || 'Failed to load user profiles.';
      setErrorMsg(msg);
      if (tid) notify.update(tid, 'error', msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openUserDrawer = async (profile) => {
    setSelectedUser(profile);
    setConfirmRoleChange(null);
    setUserOrders([]);
    if (!supabase || !profile?.id) return;

    setOrdersLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('id, order_code, service_slug, status, budget, quote_amount, created_at')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });
      if (!error) {
        setUserOrders(data || []);
      }
    } catch {
      // Ignore quietly
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleRoleUpdate = async (targetUser, nextRole) => {
    if (!supabase || !targetUser?.id) return;
    if (targetUser.id === currentUser?.id && nextRole !== 'admin') {
      notify.error('You cannot remove your own admin role.');
      return;
    }

    setUpdatingRole(true);
    const actionLabel = nextRole === 'admin' ? 'Promoting to Admin...' : 'Changing role to Client...';
    const tid = notify.loading(actionLabel);

    try {
      // Preferred: secure SECURITY DEFINER RPC (checks is_admin, prevents self-demotion & last-admin lockout)
      let rpcErr = null;
      const { data, error } = await supabase.rpc('admin_set_user_role', {
        p_user_id: targetUser.id,
        p_role: nextRole,
      });
      rpcErr = error;

      // Fallback to direct RLS-protected update only if the new RPC hasn't been deployed yet
      if (rpcErr && (rpcErr.code === 'PGRST202' || /could not find the function/i.test(rpcErr.message || ''))) {
        const fallback = await supabase
          .from('user_profiles')
          .update({ role: nextRole })
          .eq('id', targetUser.id)
          .select('id, email, full_name, role')
          .single();
        if (fallback.error) throw fallback.error;
      } else if (rpcErr) {
        throw rpcErr;
      } else if (Array.isArray(data) && data.length === 0) {
        throw new Error('Role update returned no record.');
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === targetUser.id ? { ...u, role: nextRole } : u))
      );
      setSelectedUser((prev) => (prev && prev.id === targetUser.id ? { ...prev, role: nextRole } : prev));
      setConfirmRoleChange(null);

      if (targetUser.id === currentUser?.id) {
        await refreshProfile();
      }

      notify.update(
        tid,
        'success',
        nextRole === 'admin'
          ? `${targetUser.full_name || targetUser.email} is now an Admin.`
          : `${targetUser.full_name || targetUser.email} was changed back to Client.`
      );
    } catch (err) {
      notify.update(tid, 'error', err?.message || 'Failed to update user role.');
    } finally {
      setUpdatingRole(false);
    }
  };

  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const clients = total - admins;
    return { total, admins, clients };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === 'Admins' && u.role !== 'admin') return false;
      if (roleFilter === 'Clients' && u.role === 'admin') return false;
      if (!q) return true;
      return [u.full_name, u.email, u.phone, u.whatsapp, u.location, u.role]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q));
    });
  }, [users, search, roleFilter]);

  const cleanWaDigits = (val) => String(val || '').replace(/[^\d]/g, '');

  const getInitial = (u) => (u?.full_name || u?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-[30px] sm:text-[36px] leading-tight text-[var(--text)]">
            Users &amp; <span className="text-[#ff5a00]">Roles</span>
          </h1>
          <p className="text-[14px] text-[var(--muted)] mt-1">
            Inspect registered accounts, linked orders, and promote or manage admin access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadUsers(true)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-[var(--line)] bg-[var(--card)] text-[13.5px] font-medium text-[var(--text)] hover:border-[#ff5a00]/50 cursor-pointer transition-colors disabled:opacity-60 w-full sm:w-auto shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Users</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Total Users', value: stats.total, icon: Users, accent: 'text-[var(--text)]' },
          { label: 'Administrators', value: stats.admins, icon: ShieldCheck, accent: 'text-[#ff8a3d]' },
          { label: 'Clients', value: stats.clients, icon: UserCheck, accent: 'text-emerald-500 dark:text-emerald-300' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <WaterCard key={item.label} interactive={false} className="p-4 sm:p-5 flex-row items-center justify-between gap-4">
              <div>
                <p className="text-[12.5px] text-[var(--muted)]">{item.label}</p>
                <p className={`font-serif text-[30px] leading-none mt-1.5 tabular-nums ${item.accent}`}>
                  {item.value}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[var(--card-2)] border border-[var(--line)] flex items-center justify-center text-[#ff8a3d] shrink-0">
                <Icon className="w-5 h-5" />
              </div>
            </WaterCard>
          );
        })}
      </div>

      {/* Search + Role Filter Pills */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--dim)] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, location..."
            className="w-full h-11 pl-10 pr-4 rounded-full border border-[var(--line)] bg-[var(--card)] text-[14px] text-[var(--text)] placeholder:text-[var(--dim)] focus:outline-none focus:border-[#ff5a00] transition-colors"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 md:pb-0">
          {ROLE_FILTERS.map((f) => {
            const active = roleFilter === f;
            return (
              <button
                key={f}
                type="button"
                onClick={() => setRoleFilter(f)}
                className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-all border ${
                  active
                    ? 'bg-[#ff5a00] border-[#ff5a00] text-[#140800] font-semibold'
                    : 'bg-[var(--card)] border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)] hover:border-[var(--line-hover)]'
                }`}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-[13.5px] text-rose-400">
          {errorMsg}
        </div>
      )}

      {/* Users Table (Desktop) & Cards (Mobile) */}
      {loading ? (
        <WaterCard interactive={false} className="p-14 items-center justify-center gap-3 text-[var(--muted)]">
          <Loader2 className="w-5 h-5 animate-spin text-[#ff5a00]" />
          <span>Loading user directory...</span>
        </WaterCard>
      ) : filteredUsers.length === 0 ? (
        <WaterCard interactive={false} className="p-12 items-center justify-center text-center gap-2">
          <Users className="w-8 h-8 text-[var(--dim)]" />
          <p className="font-semibold text-[var(--text)]">No matching users</p>
          <p className="text-[13.5px] text-[var(--muted)]">Try clearing your search or role filter.</p>
        </WaterCard>
      ) : (
        <>
          {/* Desktop Table */}
          <WaterCard interactive={false} className="hidden md:block p-0 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[12px] uppercase tracking-wider text-[var(--dim)]">
                    <th className="py-3.5 px-5 font-medium">User</th>
                    <th className="py-3.5 px-4 font-medium">Contact</th>
                    <th className="py-3.5 px-4 font-medium">Location</th>
                    <th className="py-3.5 px-4 font-medium">Orders</th>
                    <th className="py-3.5 px-4 font-medium">Role</th>
                    <th className="py-3.5 px-4 font-medium">Joined</th>
                    <th className="py-3.5 px-5 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]/60">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === currentUser?.id;
                    const isUserAdmin = u.role === 'admin';
                    return (
                      <tr
                        key={u.id}
                        onClick={() => openUserDrawer(u)}
                        className="hover:bg-[var(--card-2)]/60 transition-colors cursor-pointer"
                      >
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[13px] shrink-0 ${
                              isUserAdmin ? 'bg-[#ff5a00] text-[#140800]' : 'bg-[var(--card-2)] border border-[var(--line)] text-[var(--text)]'
                            }`}>
                              {getInitial(u)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-[14px] font-semibold text-[var(--text)] truncate flex items-center gap-1.5">
                                <span className="truncate">{u.full_name || 'Unnamed User'}</span>
                                {isSelf && (
                                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-[#ff5a00]/15 text-[#ff8a3d] shrink-0">
                                    You
                                  </span>
                                )}
                              </p>
                              <p className="font-mono text-[12px] text-[var(--muted)] truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[13px] text-[var(--muted)]">
                          {u.phone || u.whatsapp || <span className="text-[var(--dim)]">—</span>}
                        </td>
                        <td className="py-3.5 px-4 text-[13px] text-[var(--muted)] max-w-[160px] truncate">
                          {u.location || <span className="text-[var(--dim)]">—</span>}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[13px] text-[var(--text)] tabular-nums">
                          {orderCounts[u.id] || 0}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[12px] font-medium capitalize ${ROLE_BADGE[u.role] || ROLE_BADGE.client}`}>
                            {isUserAdmin && <ShieldCheck className="w-3.5 h-3.5" />}
                            {u.role || 'client'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-[12px] text-[var(--muted)] whitespace-nowrap">
                          {u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}
                        </td>
                        <td className="py-3.5 px-5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openUserDrawer(u);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--card-2)] text-[12.5px] font-medium text-[var(--text)] hover:border-[#ff5a00]/60 cursor-pointer transition-colors"
                          >
                            <span>Manage</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </WaterCard>

          {/* Mobile Stacked Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filteredUsers.map((u) => {
              const isSelf = u.id === currentUser?.id;
              const isUserAdmin = u.role === 'admin';
              return (
                <WaterCard
                  key={u.id}
                  as="button"
                  type="button"
                  onClick={() => openUserDrawer(u)}
                  className="p-4 text-left w-full gap-3 cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3 w-full">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-[14px] shrink-0 ${
                        isUserAdmin ? 'bg-[#ff5a00] text-[#140800]' : 'bg-[var(--card-2)] border border-[var(--line)] text-[var(--text)]'
                      }`}>
                        {getInitial(u)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[14.5px] font-semibold text-[var(--text)] truncate flex items-center gap-1.5">
                          <span className="truncate">{u.full_name || 'Unnamed User'}</span>
                          {isSelf && (
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-full bg-[#ff5a00]/15 text-[#ff8a3d] shrink-0">
                              You
                            </span>
                          )}
                        </p>
                        <p className="font-mono text-[11.5px] text-[var(--muted)] truncate">{u.email}</p>
                      </div>
                    </div>

                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11.5px] font-medium capitalize shrink-0 ${ROLE_BADGE[u.role] || ROLE_BADGE.client}`}>
                      {isUserAdmin && <ShieldCheck className="w-3 h-3" />}
                      {u.role || 'client'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--muted)] pt-2 border-t border-[var(--line)]/60 w-full">
                    {(u.phone || u.whatsapp) && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-[var(--dim)]" />
                        {u.phone || u.whatsapp}
                      </span>
                    )}
                    {u.location && (
                      <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                        <MapPin className="w-3.5 h-3.5 text-[var(--dim)] shrink-0" />
                        <span className="truncate">{u.location}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 ml-auto font-mono text-[12px] text-[var(--text)]">
                      <Package className="w-3.5 h-3.5 text-[#ff8a3d]" />
                      {orderCounts[u.id] || 0}
                    </span>
                  </div>
                </WaterCard>
              );
            })}
          </div>
        </>
      )}

      {/* USER DETAILS & ROLE MANAGEMENT DRAWER */}
      <AnimatePresence>
        {selectedUser && (
          <div className="fixed inset-0 z-50 flex justify-end">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setSelectedUser(null);
                setConfirmRoleChange(null);
              }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 36 }}
              className="relative z-10 w-full max-w-lg h-full bg-[var(--card)] border-l border-[var(--line)] flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="shrink-0 p-4 sm:p-5 border-b border-[var(--line)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-[16px] shrink-0 ${
                    selectedUser.role === 'admin'
                      ? 'bg-[#ff5a00] text-[#140800]'
                      : 'bg-[var(--card-2)] border border-[var(--line)] text-[var(--text)]'
                  }`}>
                    {getInitial(selectedUser)}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-[16px] text-[var(--text)] truncate">
                      {selectedUser.full_name || 'Unnamed User'}
                    </h2>
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-medium capitalize mt-0.5 ${ROLE_BADGE[selectedUser.role] || ROLE_BADGE.client}`}>
                      {selectedUser.role === 'admin' && <ShieldCheck className="w-3 h-3" />}
                      {selectedUser.role || 'client'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedUser(null);
                    setConfirmRoleChange(null);
                  }}
                  aria-label="Close user details"
                  className="w-9 h-9 rounded-full border border-[var(--line)] bg-[var(--card-2)] inline-flex items-center justify-center cursor-pointer shrink-0 hover:border-[var(--line-hover)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-5">
                {/* Profile Details */}
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-4 flex flex-col gap-3">
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
                    Account Details
                  </p>
                  <div className="flex items-start gap-2.5 text-[13.5px]">
                    <Mail className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
                    <a
                      href={`mailto:${selectedUser.email}`}
                      className="text-[var(--text)] hover:text-[#ff8a3d] break-all transition-colors"
                    >
                      {selectedUser.email || '—'}
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[13.5px]">
                    <span className="flex items-center gap-2.5 text-[var(--text)] min-w-0">
                      <Phone className="w-4 h-4 text-[#ff8a3d] shrink-0" />
                      <span className="truncate">{selectedUser.phone || selectedUser.whatsapp || 'Not provided'}</span>
                    </span>
                    {cleanWaDigits(selectedUser.whatsapp || selectedUser.phone) && (
                      <a
                        href={`https://wa.me/${cleanWaDigits(selectedUser.whatsapp || selectedUser.phone)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[12px] font-medium shrink-0 hover:bg-emerald-500/25 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                  </div>
                  <div className="flex items-start gap-2.5 text-[13.5px]">
                    <MapPin className="w-4 h-4 text-[#ff8a3d] shrink-0 mt-0.5" />
                    <span className="text-[var(--text)]">{selectedUser.location || 'Not provided'}</span>
                  </div>
                  <div className="flex items-center gap-2.5 text-[13.5px]">
                    <Calendar className="w-4 h-4 text-[#ff8a3d] shrink-0" />
                    <span className="text-[var(--muted)]">
                      Joined{' '}
                      {selectedUser.created_at
                        ? new Date(selectedUser.created_at).toLocaleString()
                        : '—'}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[var(--line)]/60">
                    <p className="font-mono text-[11px] text-[var(--dim)] break-all">
                      UID: {selectedUser.id}
                    </p>
                  </div>
                </div>

                {/* Role Management */}
                <div className="rounded-2xl border border-[#ff5a00]/30 bg-[#ff5a00]/[0.06] p-4 flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#ff8a3d]" />
                    <p className="font-semibold text-[14px] text-[var(--text)]">Role &amp; Admin Access</p>
                  </div>

                  {selectedUser.id === currentUser?.id ? (
                    <p className="text-[13px] text-[var(--muted)] leading-relaxed">
                      This is your currently signed-in admin account. For safety, you cannot remove your own admin privileges.
                    </p>
                  ) : confirmRoleChange ? (
                    <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 flex flex-col gap-3">
                      <div className="flex items-start gap-2 text-[13px] text-[var(--text)]">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <p>
                          {confirmRoleChange === 'admin'
                            ? `Grant full Admin Panel access to ${selectedUser.full_name || selectedUser.email}? They will be able to manage orders, settings, quotations, and users.`
                            : `Remove Admin access from ${selectedUser.full_name || selectedUser.email} and revert them to a regular Client account?`}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={updatingRole}
                          onClick={() => setConfirmRoleChange(null)}
                          className="px-3.5 py-2 rounded-full border border-[var(--line)] bg-[var(--card)] text-[13px] font-medium text-[var(--text)] cursor-pointer disabled:opacity-60"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={updatingRole}
                          onClick={() => handleRoleUpdate(selectedUser, confirmRoleChange)}
                          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-[13px] font-semibold cursor-pointer disabled:opacity-60 ${
                            confirmRoleChange === 'admin'
                              ? 'bg-[#ff5a00] text-[#140800]'
                              : 'bg-rose-500 text-white'
                          }`}
                        >
                          {updatingRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>Confirm</span>
                        </button>
                      </div>
                    </div>
                  ) : selectedUser.role === 'admin' ? (
                    <>
                      <p className="text-[13px] text-[var(--muted)]">
                        This user currently has full Admin Panel privileges.
                      </p>
                      <button
                        type="button"
                        onClick={() => setConfirmRoleChange('client')}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border border-rose-500/35 bg-rose-500/10 text-rose-400 text-[13.5px] font-semibold hover:bg-rose-500/20 cursor-pointer transition-colors"
                      >
                        <ShieldOff className="w-4 h-4" />
                        <span>Demote to Client</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="text-[13px] text-[var(--muted)]">
                        Regular client account. Promote to grant full access to the Admin Panel.
                      </p>
                      <button
                        type="button"
                        onClick={() => setConfirmRoleChange('admin')}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-b from-[#ff8a3d] to-[#ff5a00] text-[#140800] text-[13.5px] font-semibold hover:brightness-105 cursor-pointer transition-all"
                      >
                        <ShieldCheck className="w-4 h-4" />
                        <span>Make Admin</span>
                      </button>
                    </>
                  )}
                </div>

                {/* User Orders */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--dim)]">
                      Orders ({userOrders.length})
                    </p>
                  </div>

                  {ordersLoading ? (
                    <div className="py-6 flex items-center justify-center gap-2 text-[13px] text-[var(--muted)]">
                      <Loader2 className="w-4 h-4 animate-spin text-[#ff5a00]" />
                      <span>Loading orders...</span>
                    </div>
                  ) : userOrders.length === 0 ? (
                    <div className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] p-5 text-center text-[13px] text-[var(--muted)]">
                      This user has not placed any orders yet.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5">
                      {userOrders.map((o) => (
                        <Link
                          key={o.id}
                          to={`/admin/orders?selected=${encodeURIComponent(o.id)}`}
                          onClick={() => setSelectedUser(null)}
                          className="rounded-2xl border border-[var(--line)] bg-[var(--bg-elev)] hover:border-[#ff5a00]/50 p-3.5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono text-[12px] font-semibold text-[#ff8a3d]">
                                {o.order_code}
                              </span>
                              <span className={`px-2 py-0.5 rounded-full border text-[10.5px] font-medium ${ORDER_STATUS_BADGE[o.status] || ORDER_STATUS_BADGE.Received}`}>
                                {o.status}
                              </span>
                            </div>
                            <p className="text-[13px] text-[var(--text)] capitalize truncate mt-1">
                              {(o.service_slug || 'Custom project').replace(/-/g, ' ')}
                            </p>
                            <p className="font-mono text-[11.5px] text-[var(--muted)] mt-0.5">
                              {o.quote_amount !== null && o.quote_amount !== undefined
                                ? `$${Number(o.quote_amount).toLocaleString()} quoted`
                                : o.budget || 'Pending quote'}
                              {' · '}
                              {new Date(o.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-[var(--dim)] shrink-0" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
