import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail } from 'lucide-react';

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
            Founded by Krishna Ranganath Ganachari • Guledgudda, Bagalkot District, Karnataka
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
          <a href="tel:+918105682862" className="inline-flex items-center gap-1 text-emerald-700 hover:underline">
            <Phone className="h-3.5 w-3.5" /> 8105682862
          </a>
          <a
            href="mailto:tablepilotofficial@gmail.com"
            className="inline-flex items-center gap-1 text-brand-700 hover:underline"
          >
            <Mail className="h-3.5 w-3.5" /> tablepilotofficial@gmail.com
          </a>
          <Link to="/shops" className="hover:text-brand-700">Browse Shops</Link>
          <Link to="/login" className="hover:text-brand-700">Login</Link>
        </div>
      </div>
    </footer>
  );
}
