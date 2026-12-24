export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const ORDER_STATUS_META = {
  PLACED: { label: 'Placed', color: 'bg-blue-100 text-blue-800' },
  ACCEPTED: { label: 'Accepted', color: 'bg-indigo-100 text-indigo-800' },
  PREPARING: { label: 'Preparing', color: 'bg-amber-100 text-amber-800' },
  READY_FOR_PICKUP: { label: 'Ready for Pickup', color: 'bg-purple-100 text-purple-800' },
  OUT_FOR_DELIVERY: { label: 'Out for Delivery', color: 'bg-orange-100 text-orange-800' },
  DELIVERED: { label: 'Delivered', color: 'bg-emerald-100 text-emerald-800' },
  PICKED_UP: { label: 'Picked Up', color: 'bg-emerald-100 text-emerald-800' },
  REJECTED: { label: 'Rejected', color: 'bg-rose-100 text-rose-800' },
  CANCELLED: { label: 'Cancelled', color: 'bg-slate-200 text-slate-700' },
};
