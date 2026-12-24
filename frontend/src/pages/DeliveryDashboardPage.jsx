import React, { useEffect, useState } from 'react';
import { Truck, Phone, MapPin, CheckCircle2, Wallet } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR, formatDateTime } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function DeliveryDashboardPage() {
  const [assignments, setAssignments] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const [aRes, eRes] = await Promise.all([
        apiFetch('/delivery/assignments'),
        apiFetch('/delivery/earnings'),
      ]);
      setAssignments(aRes.assignments || []);
      setEarnings(eRes);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAccept = async (orderId) => {
    try {
      await apiFetch(`/delivery/assignments/${orderId}/accept`, { method: 'POST' });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStatus = async (orderId, status) => {
    try {
      await apiFetch(`/delivery/assignments/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      loadData();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">Delivery Partner Panel</h1>
        <p className="text-xs text-slate-500">Manage pickups, drop-offs, and your delivery earnings.</p>
      </div>

      {/* Earnings KPIs */}
      {earnings && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Completed Deliveries</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{earnings.total_deliveries}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Total Earned</p>
            <p className="mt-1 text-xl font-extrabold text-brand-700">{formatINR(earnings.total_earned_inr)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Paid Out</p>
            <p className="mt-1 text-xl font-extrabold text-emerald-700">{formatINR(earnings.paid_out_inr)}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Pending Payout</p>
            <p className="mt-1 text-xl font-extrabold text-amber-600">{formatINR(earnings.pending_payout_inr)}</p>
          </div>
        </div>
      )}

      {/* Assignments */}
      <section className="space-y-4">
        <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
          <Truck className="h-5 w-5 text-brand-700" /> Delivery Assignments ({assignments.length})
        </h2>

        {assignments.length === 0 ? (
          <EmptyState title="No delivery assignments right now" subtitle="New accepted delivery orders will appear here." />
        ) : (
          assignments.map((o) => (
            <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-extrabold text-slate-900">{o.order_number}</span>
                  <span className="ml-2 text-xs text-slate-500">{formatDateTime(o.created_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">Collect: {formatINR(o.total_inr)} ({o.payment_method.toUpperCase()})</span>
                  <StatusBadge status={o.status} />
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3 text-xs">
                  <p className="font-bold uppercase text-slate-500">Pickup From</p>
                  <p className="mt-1 font-bold text-slate-900">{o.shop?.name}</p>
                  <p className="flex items-center gap-1 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-brand-700" /> {o.shop?.address}
                  </p>
                  <a href={`tel:${o.shop?.phone}`} className="mt-1 inline-flex items-center gap-1 font-bold text-brand-700">
                    <Phone className="h-3 w-3" /> {o.shop?.phone}
                  </a>
                </div>

                <div className="rounded-xl bg-slate-50 p-3 text-xs">
                  <p className="font-bold uppercase text-slate-500">Deliver To</p>
                  <p className="mt-1 font-bold text-slate-900">{o.customer?.full_name}</p>
                  <p className="flex items-center gap-1 text-slate-600">
                    <MapPin className="h-3.5 w-3.5 text-amber-600" /> {o.delivery_address}
                  </p>
                  <a href={`tel:${o.customer?.mobile}`} className="mt-1 inline-flex items-center gap-1 font-bold text-brand-700">
                    <Phone className="h-3 w-3" /> {o.customer?.mobile}
                  </a>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {!o.is_assigned_to_me && (
                  <button
                    type="button"
                    onClick={() => handleAccept(o.id)}
                    className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800"
                  >
                    Accept Delivery Assignment
                  </button>
                )}
                {o.is_assigned_to_me && ['ACCEPTED', 'PREPARING'].includes(o.status) && (
                  <button
                    type="button"
                    onClick={() => handleStatus(o.id, 'OUT_FOR_DELIVERY')}
                    className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950"
                  >
                    Picked Up — Start Delivery
                  </button>
                )}
                {o.is_assigned_to_me && o.status === 'OUT_FOR_DELIVERY' && (
                  <button
                    type="button"
                    onClick={() => handleStatus(o.id, 'DELIVERED')}
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
                  >
                    <CheckCircle2 className="h-4 w-4" /> Mark Delivered
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </section>

      {/* Payout History */}
      {earnings?.payouts?.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
            <Wallet className="h-4 w-4 text-brand-700" /> Payout History
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Order ID</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {earnings.payouts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 font-mono">{p.order_id}</td>
                    <td className="py-2 font-bold">{formatINR(p.amount_inr)}</td>
                    <td className="py-2">
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${p.status === 'paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                        {p.status}
                      </span>
                    </td>
                    <td className="py-2 text-slate-500">{formatDateTime(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
