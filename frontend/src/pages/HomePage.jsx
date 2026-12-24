import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Sparkles, ArrowRight, Bell, Phone, Ban } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useLocationTown } from '../context/LocationContext';
import { useLanguage } from '../i18n/LanguageContext';
import ShopCard from '../components/ShopCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

const FALLBACK_IMAGES = {
  grocery: '/images/kirana.png',
  vegetables: '/images/vegetables.png',
  fruits: '/images/fruits.png',
  restaurants: '/images/hotel.png',
  medical: '/images/medical.png',
  electronics: '/images/electronics.png',
  'mobile-shops': '/images/mobile.png',
  clothing: '/images/khana.png',
  hardware: '/images/hardware.png',
  plumbers: '/images/plumbing.png',
  electricians: '/images/services.png',
  mechanics: '/images/mechanic.png',
};

export default function HomePage() {
  const { town } = useLocationTown();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [shops, setShops] = useState([]);
  const [ads, setAds] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [blockedCategoryMsg, setBlockedCategoryMsg] = useState('');

  useEffect(() => {
    setLoading(true);
    const qTown = encodeURIComponent(town);
    Promise.all([
      apiFetch('/public/categories'),
      apiFetch(`/public/shops?town=${qTown}`),
      apiFetch(`/public/ads?town=${qTown}`),
      apiFetch('/public/notifications').catch(() => ({ notifications: [] })),
    ])
      .then(([catRes, shopRes, adRes, notifRes]) => {
        setCategories(catRes.categories || []);
        setShops(shopRes.shops || []);
        setAds(adRes.ads || []);
        setNotifications(notifRes.notifications || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [town]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/shops?search=${encodeURIComponent(searchText)}`);
  };

  const latestNotif = notifications[0];
  const featuredShops = shops.filter((s) => s.is_featured);

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4">
      {/* Compact Header + Search (replaces oversized hero banner) */}
      <section className="rounded-2xl border border-orange-100 bg-white p-3.5 shadow-sm">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-extrabold text-brand-700">TownKart</p>
            <p className="text-[11px] text-slate-500">
              {town === 'All' ? 'All Karnataka' : town} • Order from ₹10
            </p>
          </div>
          <a
            href="tel:+918105682862"
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100"
          >
            <Phone className="h-3.5 w-3.5" />
            Call 8105682862
          </a>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-brand-500 focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-800 sm:text-sm"
          >
            Search
          </button>
        </form>
      </section>

      {/* Live Customer Notification Banner when a category is re-enabled */}
      {latestNotif && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-900">
          <Bell className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-extrabold">{latestNotif.title}</p>
            <p className="text-[11px] text-emerald-800">{latestNotif.message}</p>
          </div>
        </div>
      )}

      {/* Temporarily unavailable popup banner */}
      {blockedCategoryMsg && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="inline-flex items-center gap-1.5">
            <Ban className="h-4 w-4 shrink-0" />
            {blockedCategoryMsg}
          </span>
          <button
            type="button"
            onClick={() => setBlockedCategoryMsg('')}
            className="rounded-lg bg-white px-2 py-1 text-[11px] font-bold text-rose-700"
          >
            OK
          </button>
        </div>
      )}

      {/* Categories Grid Immediately Visible with Real Photos */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">{t.browseCategories}</h2>
          <Link to="/shops" className="text-xs font-semibold text-brand-700 hover:underline">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 md:grid-cols-6">
          {categories.map((cat) => {
            const label = lang === 'kn' ? cat.name_kn : cat.name_en;
            const imgSrc = cat.image_url || FALLBACK_IMAGES[cat.slug] || '/images/kirana.png';
            const disabled = cat.is_active === false;

            if (disabled) {
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBlockedCategoryMsg(`${cat.name_en} is temporarily unavailable.`)}
                  className="relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-center opacity-70"
                >
                  <div className="relative h-20 w-full overflow-hidden bg-slate-200 sm:h-24">
                    <img src={imgSrc} alt={label} className="h-full w-full object-cover grayscale" />
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/55 px-1">
                      <span className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                        Unavailable
                      </span>
                    </div>
                  </div>
                  <span className="px-1.5 py-2 text-[11px] font-bold text-slate-500">{label}</span>
                </button>
              );
            }

            return (
              <Link
                key={cat.id}
                to={`/shops?category=${cat.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-center shadow-sm transition hover:border-brand-500 hover:shadow-md"
              >
                <div className="h-20 w-full overflow-hidden bg-slate-100 sm:h-24">
                  <img
                    src={imgSrc}
                    alt={label}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                </div>
                <span className="px-1.5 py-2 text-[11px] font-bold text-slate-800">{label}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Promotional Ads */}
      {ads.length > 0 && (
        <section className="grid gap-3 sm:grid-cols-2">
          {ads.map((ad) => (
            <div
              key={ad.id}
              className="flex flex-col justify-between rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50 p-4"
            >
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                  <Sparkles className="h-3 w-3" />
                  {ad.badge_text || 'Featured'}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold text-slate-900">{ad.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600">{ad.subtitle}</p>
              </div>
              {ad.shop_id && (
                <Link
                  to={`/shops/${ad.shop_id}`}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:underline"
                >
                  {t.viewShop} <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          ))}
        </section>
      )}

      {loading ? (
        <LoadingState message={t.loading} />
      ) : shops.length === 0 ? (
        <EmptyState
          title={`No approved shops in ${town} yet`}
          subtitle="Try switching the town selector at the top to Guledgudda or All Karnataka."
        />
      ) : (
        <>
          {featuredShops.length > 0 && (
            <section>
              <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg">
                <Sparkles className="h-4 w-4 text-amber-500" />
                {t.featuredShops}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {featuredShops.map((shop) => (
                  <ShopCard key={shop.id} shop={shop} />
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-base font-extrabold text-slate-900 sm:text-lg">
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
