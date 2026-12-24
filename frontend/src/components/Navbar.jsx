import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  MapPin,
  ShoppingCart,
  Store,
  User,
  Home,
  Package,
  ShieldCheck,
  Truck,
  Languages,
  LogIn,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useLocationTown } from '../context/LocationContext';
import { useLanguage } from '../i18n/LanguageContext';

export default function Navbar() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const { town, setTown, availableTowns } = useLocationTown();
  const { lang, toggleLanguage, t } = useLanguage();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  const panelLink =
    user?.role === 'admin'
      ? { to: '/admin', label: t.adminPanel, icon: ShieldCheck }
      : user?.role === 'manager'
      ? { to: '/manager', label: 'Orders Manager', icon: ShieldCheck }
      : user?.role === 'delivery'
      ? { to: '/delivery', label: t.deliveryPanel, icon: Truck }
      : null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 font-bold text-white shadow-sm">
                TK
              </div>
              <div className="leading-tight">
                <span className="block text-base font-extrabold tracking-tight text-slate-900">
                  {t.appName}
                </span>
                <span className="hidden text-[11px] text-slate-500 sm:block">
                  Guledgudda & Karnataka
                </span>
              </div>
            </Link>

            <div className="hidden items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 sm:flex">
              <MapPin className="h-3.5 w-3.5 text-brand-700" />
              <select
                aria-label="Select town"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                className="bg-transparent font-medium text-slate-800 focus:outline-none"
              >
                {availableTowns.map((tw) => (
                  <option key={tw} value={tw}>
                    {tw === 'All' ? t.allTowns : tw}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive('/') ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.home}
            </Link>
            <Link
              to="/shops"
              className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                isActive('/shops') ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.shops}
            </Link>
            {user && (
              <Link
                to="/orders"
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive('/orders') ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t.orders}
              </Link>
            )}
            {panelLink && (
              <Link
                to={panelLink.to}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive(panelLink.to)
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <panelLink.icon className="h-4 w-4" />
                {panelLink.label}
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => toggleLanguage()}
              className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              title="Switch English / ಕನ್ನಡ"
            >
              <Languages className="h-3.5 w-3.5 text-brand-700" />
              <span>{lang === 'en' ? 'ಕನ್ನಡ' : 'EN'}</span>
            </button>

            <Link
              to="/cart"
              className="relative flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              <ShoppingCart className="h-4 w-4 text-brand-700" />
              <span className="hidden sm:inline">{t.cart}</span>
              {itemCount > 0 && (
                <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-700 px-1 text-[11px] font-bold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            {user ? (
              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                <User className="h-4 w-4" />
                <span className="hidden max-w-[100px] truncate sm:inline">
                  {user.full_name.split(' ')[0]}
                </span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-800"
              >
                <LogIn className="h-4 w-4" />
                <span>{t.login}</span>
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50 px-4 py-1.5 text-xs sm:hidden">
          <div className="flex items-center gap-1 text-slate-600">
            <MapPin className="h-3.5 w-3.5 text-brand-700" />
            <span>{t.selectTown}:</span>
            <select
              aria-label="Select town mobile"
              value={town}
              onChange={(e) => setTown(e.target.value)}
              className="bg-transparent font-semibold text-slate-900 focus:outline-none"
            >
              {availableTowns.map((tw) => (
                <option key={tw} value={tw}>
                  {tw === 'All' ? t.allTowns : tw}
                </option>
              ))}
            </select>
          </div>
          {panelLink && (
            <Link to={panelLink.to} className="font-semibold text-amber-800 underline">
              {panelLink.label}
            </Link>
          )}
        </div>
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-slate-200 bg-white py-2 shadow-lg md:hidden">
        <Link
          to="/"
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            isActive('/') ? 'text-brand-700' : 'text-slate-500'
          }`}
        >
          <Home className="h-5 w-5" />
          <span>{t.home}</span>
        </Link>
        <Link
          to="/shops"
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            isActive('/shops') ? 'text-brand-700' : 'text-slate-500'
          }`}
        >
          <Store className="h-5 w-5" />
          <span>{t.shops}</span>
        </Link>
        <Link
          to="/cart"
          className={`relative flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            isActive('/cart') ? 'text-brand-700' : 'text-slate-500'
          }`}
        >
          <ShoppingCart className="h-5 w-5" />
          <span>{t.cart}</span>
          {itemCount > 0 && (
            <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-700 px-1 text-[10px] font-bold text-white">
              {itemCount}
            </span>
          )}
        </Link>
        <Link
          to={user ? '/orders' : '/login'}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            isActive('/orders') ? 'text-brand-700' : 'text-slate-500'
          }`}
        >
          <Package className="h-5 w-5" />
          <span>{user ? t.orders : t.login}</span>
        </Link>
        <Link
          to={user ? '/profile' : '/register'}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-medium ${
            isActive('/profile') ? 'text-brand-700' : 'text-slate-500'
          }`}
        >
          <User className="h-5 w-5" />
          <span>{user ? t.profile : t.register}</span>
        </Link>
      </nav>
    </>
  );
}
