import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white pb-20 pt-8 md:pb-8">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-700 text-xs font-bold text-white">
              TK
            </span>
            <span className="font-bold text-slate-900">TownKart</span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Founded by Krishna Ranganath Ganachari • Launching in Guledgudda, Bagalkot District, Karnataka
          </p>
        </div>
        <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-600">
          <Link to="/shops" className="hover:text-brand-700">Browse Shops</Link>
          <Link to="/login" className="hover:text-brand-700">Super Admin</Link>
          <Link to="/login" className="hover:text-brand-700">Demo Login</Link>
        </div>
      </div>
    </footer>
  );
}
