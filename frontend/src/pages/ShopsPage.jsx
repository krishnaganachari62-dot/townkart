import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useLocationTown } from '../context/LocationContext';
import { useLanguage } from '../i18n/LanguageContext';
import ShopCard from '../components/ShopCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';
import { formatINR } from '../utils/format';

export default function ShopsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { town } = useLocationTown();
  const { lang, t } = useLanguage();

  const initialCat = searchParams.get('category') || '';
  const initialSearch = searchParams.get('search') || '';

  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [category, setCategory] = useState(initialCat);
  const [search, setSearch] = useState(initialSearch);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/public/categories').then((res) => setCategories(res.categories || [])).catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (town) params.set('town', town);
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());

    Promise.all([
      apiFetch(`/public/shops?${params.toString()}`),
      search.trim()
        ? apiFetch(`/public/products?town=${encodeURIComponent(town)}&search=${encodeURIComponent(search.trim())}`)
        : Promise.resolve({ products: [] }),
    ])
      .then(([shopRes, prodRes]) => {
        setShops(shopRes.shops || []);
        setProducts(prodRes.products || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [town, category, search]);

  const selectedCategoryObj = categories.find((c) => c.slug === category || c.id === category);
  const isCategoryDisabled = selectedCategoryObj && selectedCategoryObj.is_active === false;

  const selectCategory = (slug) => {
    setCategory(slug);
    const next = new URLSearchParams(searchParams);
    if (slug) next.set('category', slug);
    else next.delete('category');
    setSearchParams(next);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm focus:border-brand-600 focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-500" />
          <select
            value={category}
            onChange={(e) => selectCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium text-slate-800 focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.slug}>
                {lang === 'kn' ? c.name_kn : c.name_en}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isCategoryDisabled ? (
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-8 text-center">
          <h2 className="text-lg font-extrabold text-rose-800">
            {selectedCategoryObj.name_en} is Temporarily Unavailable
          </h2>
          <p className="mt-1 text-xs text-rose-700">
            This category is currently turned off by the TownKart admin. Please check back soon or call 8105682862.
          </p>
          <a
            href="tel:+918105682862"
            className="mt-4 inline-block rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            Call 8105682862
          </a>
        </div>
      ) : loading ? (
        <LoadingState message={t.loading} />
      ) : (
        <>
          {products.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Matching Products ({products.length})
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {products.slice(0, 8).map((p) => (
                  <Link
                    key={p.id}
                    to={`/shops/${p.shop_id}`}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 hover:border-brand-500"
                  >
                    <p className="font-bold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.shop_name} • {p.shop_town}</p>
                    <p className="mt-2 text-sm font-extrabold text-brand-700">{formatINR(p.price_inr)}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              {t.shops} ({shops.length})
            </h2>
            {shops.length === 0 ? (
              <EmptyState
                title="No matching shops found"
                subtitle="Try clearing your search filter or switching towns."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shops.map((shop) => (
                  <ShopCard key={shop.id} shop={shop} />
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
