import React, { useEffect, useState } from 'react';
import { RefreshCw, MapPin, Phone, CheckCircle2, Clock } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

const STATUS_OPTIONS = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PICKED_UP',
  'REJECTED',
];

export default function ManagerDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [msg, setMsg] = useState('');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/admin/orders');
      setOrders(res.orders || []);
      const next = {};
      (res.orders || []).forEach((o) => {
        next[o.id] = {
          status: o.status,
          location_note: o.location_note || '',
          eta_minutes: o.eta_minutes ?? 30,
        };
      });
      setDrafts(next);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateOrder = async (orderId) => {
    setSavingId(orderId);
    setMsg('');
    try {
      const d = drafts[orderId];
      await apiFetch(`/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: d.status,
          location_note: d.location_note,
          eta_minutes: Number(d.eta_minutes || 0),
        }),
      });
      setMsg('Order updated successfully.');
      await loadOrders();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Order Manager Dashboard</h1>
          <p className="text-xs text-slate-500">Manage live orders, payment status, ETA, and customer GPS pins.</p>
        </div>
        <button
          type="button"
          onClick={loadOrders}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Orders
        </button>
      </div>

      {msg && (
        <div className="mt-4 rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800">{msg}</div>
      )}

      {loading ? (
        <div className="mt-6">
          <LoadingState message="Loading live orders..." />
        </div>
      ) : orders.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          No orders placed yet.
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {orders.map((o) => {
            const d = drafts[o.id] || { status: o.status, location_note: '', eta_minutes: 30 };
            const isPaid = o.payment_status === 'paid' || o.payment_status === 'paid_demo';
            return (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-slate-900">{o.order_number}</span>
                      <StatusBadge status={o.status} />
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isPaid ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {isPaid ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                        {isPaid ? 'PAID' : 'PENDING'} ({o.payment_method})
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-700">
                      {o.shop_name} • {o.customer_name} •{' '}
                      <a href={`tel:+91${o.customer_mobile}`} className="text-emerald-700 hover:underline">
                        <Phone className="inline h-3 w-3" /> {o.customer_mobile}
                      </a>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {o.fulfillment_type === 'pickup' ? 'Self Pickup' : `Delivery: ${o.delivery_address}`}
                    </p>
                    {o.customer_location_url && (
                      <a
                        href={o.customer_location_url}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2.5 py-1 text-xs font-bold text-sky-700 hover:bg-sky-100"
                      >
                        <MapPin className="h-3.5 w-3.5" /> Open Customer Live GPS on Maps
                      </a>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-extrabold text-brand-700">{formatINR(o.total_inr)}</p>
                    <p className="text-[11px] text-slate-500">{new Date(o.created_at).toLocaleString()}</p>
                  </div>
                </div>

                {o.items?.length > 0 && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">
                    {o.items.map((it) => `${it.product_name} × ${it.quantity}`).join(' • ')}
                  </div>
                )}

                <div className="mt-3 grid gap-2 sm:grid-cols-4">
                  <select
                    value={d.status}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [o.id]: { ...d, status: e.target.value } }))}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold focus:border-brand-600 focus:outline-none"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={d.location_note}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [o.id]: { ...d, location_note: e.target.value } }))}
                    placeholder="Live location note (e.g. Near Bus Stand)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none sm:col-span-2"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      value={d.eta_minutes}
                      onChange={(e) => setDrafts((prev) => ({ ...prev, [o.id]: { ...d, eta_minutes: e.target.value } }))}
                      placeholder="ETA"
                      className="w-16 rounded-xl border border-slate-200 px-2 py-2 text-xs focus:border-brand-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={savingId === o.id}
                      onClick={() => updateOrder(o.id)}
                      className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {savingId === o.id ? 'Saving...' : 'Update'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
