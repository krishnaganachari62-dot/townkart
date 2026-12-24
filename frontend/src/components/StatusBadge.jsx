import React from 'react';
import { ORDER_STATUS_META } from '../utils/format';

export default function StatusBadge({ status }) {
  const meta = ORDER_STATUS_META[status] || {
    label: status,
    color: 'bg-slate-100 text-slate-800',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.color}`}>
      {meta.label}
    </span>
  );
}
