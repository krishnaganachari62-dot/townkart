import React from 'react';
import { Plus, Minus, UtensilsCrossed } from 'lucide-react';
import { formatINR } from '../utils/format';
import { useLanguage } from '../i18n/LanguageContext';

export default function ProductCard({ product, qtyInCart = 0, onAdd, onUpdateQty, shopOpen = true }) {
  const { lang, t } = useLanguage();
  const displayName = lang === 'kn' && product.name_kn ? product.name_kn : product.name;
  const inStock = product.is_available && product.stock_qty > 0;

  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-brand-300">
      {/* Item Image (e.g., Idli, Puri, Dosa) */}
      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={displayName}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-brand-50 text-brand-700">
            <UtensilsCrossed className="h-8 w-8 opacity-75" />
          </div>
        )}
      </div>

      {/* Item Name, Price Beside Image & Add Button */}
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h4 className="truncate text-sm font-extrabold text-slate-900">{displayName}</h4>
            <span className="shrink-0 text-base font-extrabold text-brand-700">
              {formatINR(product.price_inr)}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-500">{product.unit}</p>
          {product.description && (
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-600">
              {product.description}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2">
          <span
            className={`text-[11px] font-semibold ${
              inStock ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {inStock ? 'Available' : t.outOfStock}
          </span>

          {!inStock || !shopOpen ? (
            <span className="rounded-lg bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-400">
              {!shopOpen ? t.closed : t.outOfStock}
            </span>
          ) : qtyInCart > 0 ? (
            <div className="flex items-center gap-2 rounded-xl bg-brand-700 px-2 py-1 text-white">
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, -1)}
                className="rounded-lg p-1 hover:bg-brand-800"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[18px] text-center text-xs font-bold">{qtyInCart}</span>
              <button
                type="button"
                onClick={() => onUpdateQty(product.id, 1)}
                className="rounded-lg p-1 hover:bg-brand-800"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(product)}
              className="flex items-center gap-1 rounded-xl bg-brand-700 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-brand-800"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.addToCart}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
