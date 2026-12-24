import React from 'react';

export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-brand-200 border-t-brand-700" />
      <p className="mt-3 text-sm font-medium text-slate-500">{message}</p>
    </div>
  );
}
