import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR, formatDateTime } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/customer/orders')
      .then((res) => setOrders(res.orders || []))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Your Orders</h1>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          subtitle="Start shopping from local stores in Guledgudda."
          action={
            <Link
              to="/shops"
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white"
            >
              Explore Shops
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              to={`/orders/${order.id}`}
              className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-500"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Package className="h-5 w-5 text-brand-700" />
                  <span className="font-bold text-slate-900">{order.order_number}</span>
                  <span className="text-xs text-slate-500">• {order.shop?.name}</span>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {order.items?.length || 0} item(s) • {order.fulfillment_type.toUpperCase()} •{' '}
                  {formatDateTime(order.created_at)}
                </span>
                <span className="flex items-center gap-1 text-sm font-extrabold text-slate-900">
                  {formatINR(order.total_inr)}
                  <ArrowRight className="h-4 w-4 text-brand-700" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
