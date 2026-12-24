import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, MapPin, Sparkles, ArrowRight, Store } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useLocationTown } from '../context/LocationContext';
import { useLanguage } from '../i18n/LanguageContext';
import ShopCard from '../components/ShopCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function HomePage() {
  const { town } = useLocationTown();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [ads, setAds] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const qTown = encodeURIComponent(town);
    Promise.all([
      apiFetch('/public/categories'),
      apiFetch(`/public/shops?town=${qTown}`),
      apiFetch(`/public/ads?town=${qTown}`),
    ])
      .then(([catRes, shopRes, adRes]) => {
        setCategories(catRes.categories || []);
        setShops(shopRes.shops || []);
        setAds(adRes.ads || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [town]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shops?search=${encodeURIComponent(searchText)}`);
  };

  const featuredShops = shops.filter((s) => s.is_featured);

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-700 via-brand-600 to-amber-500 p-6 text-white shadow-lg sm:p-10">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <MapPin className="h-3.5 w-3.5 text-amber-300" />
            <span>{town === 'All' ? 'All Karnataka' : `${town}, Karnataka`}</span>
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
            {t.heroTitle}
          </h1>
          <p className="mt-3 text-sm text-orange-50 sm:text-base">{t.heroSubtitle}</p>

          {/* Search Bar */}
          <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full rounded-xl bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-slate-950 px-6 py-3 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Search
            </button>
          </form>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/shops"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-4 py-2 text-xs font-bold text-white backdrop-blur hover:bg-white/30"
            >
              <Store className="h-4 w-4" />
              {t.exploreShops}
            </Link>

          </div>
        </div>
      </section>

      {/* Promotional Ads */}
      {ads.length > 0 && (
        <section className="grid gap-4 sm:grid-cols-2">
          {ads.map((ad) => (
            <div
              key={ad.id}
              className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-5"
            >
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                  <Sparkles className="h-3 w-3" />
                  {ad.badge_text || 'Sponsored'}
                </span>
                <h3 className="mt-2 text-lg font-extrabold text-slate-900">{ad.title}</h3>
                <p className="mt-1 text-xs text-slate-600">{ad.subtitle}</p>
              </div>
              {ad.shop_id && (
                <Link
                  to={`/shops/${ad.shop_id}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  {t.viewShop} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
        </section>
      )}

      {/* Categories Grid */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl">{t.browseCategories}</h2>
          <Link to="/shops" className="text-xs font-semibold text-brand-700 hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              to={`/shops?category=${cat.slug}`}
              className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-3.5 text-center shadow-sm transition hover:border-brand-500 hover:bg-brand-50/40"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-700">
                {(lang === 'kn' ? cat.name_kn : cat.name_en).slice(0, 2).toUpperCase()}
              </div>
              <span className="mt-2 text-xs font-semibold text-slate-800">
                {lang === 'kn' ? cat.name_kn : cat.name_en}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {loading ? (
        <LoadingState message={t.loading} />
      ) : shops.length === 0 ? (
        <EmptyState
          title={`No approved shops in ${town} yet`}
          subtitle="Try switching the town selector at the top to Guledgudda or All Karnataka."
        />
      ) : (
        <>
          {/* Featured Shops */}
          {featuredShops.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900 sm:text-xl">
                <Sparkles className="h-5 w-5 text-amber-500" />
                {t.featuredShops}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredShops.map((shop) => (
                  <ShopCard key={shop.id} shop={shop} />
                ))}
              </div>
            </section>
          )}

          {/* All Nearby Shops */}
          <section>
            <h2 className="mb-4 text-lg font-extrabold text-slate-900 sm:text-xl">
              {t.allShops} ({shops.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <ShopCard key={shop.id} shop={shop} />
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
