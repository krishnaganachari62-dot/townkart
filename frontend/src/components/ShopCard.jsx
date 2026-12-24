import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Star, Truck, ShoppingBag, Sparkles, Clock, Store } from 'lucide-react';
import { formatINR } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

export default function ShopCard({ shop }) {
  const { lang, t } = useLanguage();
  const catName = shop.category
    ? lang === 'kn'
      ? shop.category.name_kn
      : shop.category.name_en
    : '';

  return (
    <Link
      to={`/shops/${shop.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-brand-500 hover:shadow-md"
    >
      {/* Shop / Hotel Image */}
      <div className="relative h-40 w-full overflow-hidden bg-slate-100">
        {shop.image_url ? (
          <img
            src={shop.image_url}
            alt={shop.name}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-brand-50 to-amber-100 text-brand-700">
            <Store className="h-12 w-12 opacity-70" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {shop.is_featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-sm">
              <Sparkles className="h-3 w-3" />
              Featured
            </span>
          )}
          {catName && (
            <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-800 shadow-sm">
              {catName}
            </span>
          )}
        </div>
        <span
          className={`absolute right-3 top-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm ${
            shop.is_open ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
          }`}
        >
          {shop.is_open ? t.openNow : t.closed}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-700">
            {shop.name}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-slate-600">{shop.description}</p>
        </div>

        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-600">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-brand-700" />
              <span className="truncate">
                {shop.area ? `${shop.area}, ` : ''}
                {shop.town}
              </span>
            </span>
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
              {Number(shop.rating || 4.5).toFixed(1)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-2">
              {shop.delivery_available && (
                <span className="flex items-center gap-1 text-slate-700">
                  <Truck className="h-3.5 w-3.5 text-brand-600" />
                  {Number(shop.delivery_fee) === 0 ? 'Free Delivery' : formatINR(shop.delivery_fee)}
                </span>
              )}
              {shop.pickup_available && (
                <span className="flex items-center gap-1 text-slate-700">
                  <ShoppingBag className="h-3.5 w-3.5 text-brand-600" />
                  {t.pickupAvailable}
                </span>
              )}
            </div>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Min {formatINR(shop.min_order_amount)}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
