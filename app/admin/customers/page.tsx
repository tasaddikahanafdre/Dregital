'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Search,
  Mail,
  Phone,
  MapPin,
  Download,
  Loader2,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import { formatPrice, formatDate } from '@/lib/utils';

interface AdminCustomerRow {
  id: string;
  auth_user_id?: string | null;
  email?: string | null;
  full_name: string;
  phone?: string | null;
  district?: string | null;
  area?: string | null;
  address?: string | null;
  provider?: string;
  orders_count: number;
  total_spent: number;
  last_order_at?: string | null;
  last_login_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'signed_in' | 'with_email' | 'guest'>('all');

  useEffect(() => {
    fetch('/api/admin/customers', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.customers)) {
          setCustomers(data.customers);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'signed_in' && !c.auth_user_id) return false;
      if (filter === 'with_email' && !c.email) return false;
      if (filter === 'guest' && c.auth_user_id) return false;
      if (!q) return true;
      return (
        (c.full_name || '').toLowerCase().includes(q) ||
        (c.email || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.district || '').toLowerCase().includes(q) ||
        (c.address || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  const stats = useMemo(() => {
    const total = customers.length;
    const withEmail = customers.filter((c) => Boolean(c.email)).length;
    const signedIn = customers.filter((c) => Boolean(c.auth_user_id)).length;
    const totalSpent = customers.reduce((sum, c) => sum + (c.total_spent || 0), 0);
    return { total, withEmail, signedIn, totalSpent };
  }, [customers]);

  const exportCsv = () => {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Name', 'Email', 'Phone', 'District', 'Area', 'Address', 'Account Type', 'Orders', 'Total Spent (BDT)', 'Updated'];
    const rows = filtered.map((c) => [
      esc(c.full_name),
      esc(c.email || ''),
      esc(c.phone || ''),
      esc(c.district || ''),
      esc(c.area || ''),
      esc(c.address || ''),
      esc(c.auth_user_id ? c.provider || 'signed-in' : 'guest'),
      esc(c.orders_count),
      esc(c.total_spent),
      esc(c.updated_at || c.created_at || ''),
    ]);
    const csv = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `dregital-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tight">Customers &amp; Leads</h1>
          <p className="text-xs text-neutral-400 mt-0.5">
            Collected customer emails, phone numbers, delivery addresses, and signed-in accounts.
          </p>
        </div>

        <button
          onClick={exportCsv}
          disabled={filtered.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-wider rounded-lg hover:bg-neutral-200 transition-colors disabled:opacity-40 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV ({filtered.length})</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Total Profiles</span>
            <Users className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">{stats.total}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Collected Emails</span>
            <Mail className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">{stats.withEmail}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Signed-In Accounts</span>
            <ShieldCheck className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">{stats.signedIn}</p>
        </div>
        <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 space-y-1">
          <div className="flex items-center justify-between text-neutral-400 text-xs">
            <span>Lifetime Value</span>
            <ShoppingBag className="w-4 h-4" />
          </div>
          <p className="text-2xl font-black text-white">{formatPrice(stats.totalSpent)}</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, phone, district, or address..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-neutral-950 border border-neutral-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-neutral-500 focus:outline-none focus:border-white"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: 'all', label: 'All' },
            { id: 'with_email', label: 'Has Email' },
            { id: 'signed_in', label: 'Signed-In' },
            { id: 'guest', label: 'Guests' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white text-black'
                  : 'bg-neutral-800 text-neutral-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-12 flex items-center justify-center gap-2 text-xs text-neutral-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading customer directory...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-400">
            No customer records match your filter yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-neutral-950 border-b border-neutral-800 text-neutral-400 uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Delivery Location</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-4 text-right">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800">
                {filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-neutral-800/40">
                    <td className="py-3 px-4">
                      <p className="font-bold text-white">{c.full_name || 'Customer'}</p>
                      <p className="text-[10px] text-neutral-500">
                        {c.updated_at ? `Updated ${formatDate(c.updated_at)}` : ''}
                      </p>
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      {c.email && (
                        <div className="flex items-center gap-1.5 text-neutral-200">
                          <Mail className="w-3 h-3 text-neutral-400 shrink-0" />
                          <span>{c.email}</span>
                        </div>
                      )}
                      {c.phone && (
                        <div className="flex items-center gap-1.5 text-neutral-300">
                          <Phone className="w-3 h-3 text-neutral-400 shrink-0" />
                          <span>{c.phone}</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      {(c.district || c.address) ? (
                        <div className="flex items-start gap-1.5 text-neutral-300">
                          <MapPin className="w-3 h-3 text-neutral-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="font-medium text-neutral-200">
                              {[c.area, c.district].filter(Boolean).join(', ')}
                            </p>
                            {c.address && <p className="text-[11px] text-neutral-400 line-clamp-2">{c.address}</p>}
                          </div>
                        </div>
                      ) : (
                        <span className="text-neutral-500">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                          c.auth_user_id
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : 'bg-neutral-800 text-neutral-400'
                        }`}
                      >
                        {c.auth_user_id ? c.provider || 'account' : 'guest'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-bold text-white">{c.orders_count}</td>
                    <td className="py-3 px-4 text-right font-bold text-white">{formatPrice(c.total_spent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
