import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Clock, Phone, Truck, ArrowLeft, AlertCircle, MapPin, RefreshCw } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR, formatDateTime } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

export default function OrderTrackingPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [complaintSubject, setComplaintSubject] = useState('');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintMsg, setComplaintMsg] = useState('');

  const loadOrder = (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    apiFetch(`/customer/orders/${id}`)
      .then((res) => setOrder(res.order))
      .catch((err) => setError(err.message))
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  };

  useEffect(() => {
    loadOrder();
  }, [id]);

  const handleCancel = async () => {
    if (!window.confirm('Cancel this order?')) return;
    try {
      await apiFetch(`/customer/orders/${id}/cancel`, { method: 'POST' });
      loadOrder(true);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleComplaint = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/customer/complaints', {
        method: 'POST',
        body: JSON.stringify({
          order_id: order.id,
          shop_id: order.shop_id,
          subject: complaintSubject,
          description: complaintDesc,
        }),
      });
      setComplaintSubject('');
      setComplaintDesc('');
      setComplaintMsg('Support ticket submitted to Super Admin.');
    } catch (err) {
      setComplaintMsg(err.message);
    }
  };

  if (loading) return <LoadingState />;
  if (error || !order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 text-center">
        <p className="text-rose-600">{error || 'Order not found'}</p>
      </div>
    );
  }

  const steps =
    order.fulfillment_type === 'pickup'
      ? ['PLACED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP']
      : ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];

  const currentIdx = steps.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <Link to="/orders" className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-brand-700">
          <ArrowLeft className="h-4 w-4" /> Back to Orders
        </Link>
        <button
          type="button"
          onClick={() => loadOrder(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Fetching...' : 'Refresh Live Status'}
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">Order {order.order_number}</h1>
            <p className="text-xs text-slate-500">
              {order.shop?.name} • {formatDateTime(order.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusBadge status={order.status} />
            {order.status === 'PLACED' && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                Cancel Order
              </button>
            )}
          </div>
        </div>

        {/* Live Location Update Banner */}
        {order.location_note && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-brand-200 bg-brand-50 p-4 text-xs text-brand-950">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <div>
              <p className="font-extrabold uppercase tracking-wide text-brand-800">Live Location Update</p>
              <p className="mt-0.5 text-sm font-semibold">{order.location_note}</p>
            </div>
          </div>
        )}

        {/* Status Timeline */}
        {!['REJECTED', 'CANCELLED'].includes(order.status) ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {steps.map((st, idx) => {
              const done = idx <= currentIdx;
              return (
                <div
                  key={st}
                  className={`rounded-xl border p-3 text-center ${
                    done ? 'border-brand-600 bg-brand-50 text-brand-900' : 'border-slate-200 text-slate-400'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="mx-auto h-5 w-5 text-brand-700" />
                  ) : (
                    <Clock className="mx-auto h-5 w-5" />
                  )}
                  <p className="mt-1.5 text-[11px] font-bold">{st.replaceAll('_', ' ')}</p>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-800">
            Order {order.status.toLowerCase()}. {order.rejected_reason && `Reason: ${order.rejected_reason}`}
          </div>
        )}

        {/* Location History */}
        {Array.isArray(order.location_updates) && order.location_updates.length > 0 && (
          <div className="mt-5 rounded-xl bg-slate-50 p-4 text-xs">
            <p className="font-bold uppercase tracking-wide text-slate-500">Location Timeline</p>
            <div className="mt-2 space-y-2">
              {order.location_updates.map((upd, idx) => (
                <div key={idx} className="flex items-start justify-between gap-2 border-l-2 border-brand-500 pl-3">
                  <div>
                    <p className="font-bold text-slate-900">{upd.location_note}</p>
                    <p className="text-[11px] text-slate-500">{upd.status.replaceAll('_', ' ')}</p>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-500">{formatDateTime(upd.updated_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ETA & Delivery Partner */}
        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div className="rounded-xl bg-slate-50 p-4 text-xs">
            <p className="font-bold uppercase tracking-wide text-slate-500">Fulfillment & ETA</p>
            <p className="mt-1 font-semibold text-slate-900">
              {order.fulfillment_type === 'delivery' ? 'Home Delivery' : 'Self Pickup'} • Est. {order.eta_minutes} mins
            </p>
            <p className="mt-1 text-slate-600">{order.delivery_address}</p>
          </div>

          <div className="rounded-xl bg-slate-50 p-4 text-xs">
            <p className="font-bold uppercase tracking-wide text-slate-500">Delivery Support</p>
            {order.delivery_partner ? (
              <div className="mt-1 flex items-center justify-between">
                <div>
                  <p className="flex items-center gap-1 font-bold text-slate-900">
                    <Truck className="h-4 w-4 text-brand-700" />
                    {order.delivery_partner.full_name}
                  </p>
                  <p className="text-slate-600">Mobile: {order.delivery_partner.mobile}</p>
                </div>
                <a
                  href={`tel:${order.delivery_partner.mobile}`}
                  className="rounded-lg bg-brand-700 px-3 py-1.5 font-bold text-white"
                >
                  <Phone className="inline h-3.5 w-3.5" /> Call
                </a>
              </div>
            ) : (
              <p className="mt-1 text-slate-500">
                Managed directly by TownKart Team.
              </p>
            )}
          </div>
        </div>

        {/* Items Breakdown */}
        <div className="mt-6 border-t border-slate-100 pt-4">
          <h3 className="text-sm font-bold text-slate-900">Items</h3>
          <div className="mt-2 space-y-2 text-sm">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between text-slate-700">
                <span>
                  {item.product_name} × {item.quantity}
                </span>
                <span className="font-semibold">{formatINR(item.line_total_inr)}</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-100 pt-2 text-slate-600">
              <span>Delivery Fee</span>
              <span>{formatINR(order.delivery_fee_inr)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900">
              <span>Total Paid / Payable ({order.payment_method.toUpperCase()})</span>
              <span>{formatINR(order.total_inr)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Report an Issue */}
      <form onSubmit={handleComplaint} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <AlertCircle className="h-4 w-4 text-amber-600" /> Report an Issue with this Order
        </h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Subject (e.g., Missing item)"
            value={complaintSubject}
            onChange={(e) => setComplaintSubject(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
          />
          <input
            type="text"
            required
            placeholder="Describe the issue..."
            value={complaintDesc}
            onChange={(e) => setComplaintDesc(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
          />
        </div>
        <div className="mt-3 flex items-center justify-between">
          {complaintMsg ? <span className="text-xs font-semibold text-brand-700">{complaintMsg}</span> : <span />}
          <button
            type="submit"
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
          >
            Submit Complaint
          </button>
        </div>
      </form>
    </div>
  );
}
