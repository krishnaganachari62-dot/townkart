import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  Store,
  Users,
  Wallet,
  Settings,
  Megaphone,
  Layers,
  BarChart3,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle2,
  UtensilsCrossed,
  MapPin,
  Trash2,
  Plus,
} from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR, formatDateTime } from '../utils/format';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';

const TOWNS = ['Guledgudda', 'Bagalkot', 'Vijayapura', 'Hubli-Dharwad'];
const ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PICKED_UP',
  'REJECTED',
];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('orders');
  const [dashboard, setDashboard] = useState(null);
  const [orders, setOrders] = useState([]);
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [ads, setAds] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [banner, setBanner] = useState({ type: '', text: '' });

  // Order inline drafts (status, location_note, eta_minutes)
  const [orderDrafts, setOrderDrafts] = useState({});

  // Product / Item manager state
  const [productShopFilter, setProductShopFilter] = useState('all');
  const [newProduct, setNewProduct] = useState({
    shop_id: 'shop-05',
    name: '',
    name_kn: '',
    unit: '1 plate',
    price_inr: '',
    stock_qty: 50,
    image_url: '/images/idli.png',
    description: '',
  });
  const [priceDrafts, setPriceDrafts] = useState({});

  // New Shop / Hotel form
  const [newShop, setNewShop] = useState({
    name: '',
    category_id: 'cat-04',
    town: 'Guledgudda',
    address: 'Main Road, Guledgudda',
    phone: '9900000001',
    opening_hours: '07:00 AM - 10:00 PM',
    delivery_fee: 20,
    image_url: '/images/hotel.png',
    description: '',
  });

  // Filters & search
  const [shopSearch, setShopSearch] = useState('');
  const [shopTownFilter, setShopTownFilter] = useState('All');
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');

  // Other forms
  const [newCat, setNewCat] = useState({ name_en: '', name_kn: '' });
  const [newExpense, setNewExpense] = useState({ title: '', category: 'operations', amount_inr: '', notes: '' });
  const [newAd, setNewAd] = useState({ title: '', subtitle: '', town: 'Guledgudda', monthly_fee_inr: 799 });
  const [settingsMsg, setSettingsMsg] = useState('');

  const showBanner = (type, text) => {
    setBanner({ type, text });
    window.clearTimeout(window.__slBannerTimer);
    window.__slBannerTimer = window.setTimeout(() => setBanner({ type: '', text: '' }), 4500);
  };

  const loadAll = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const [dRes, oRes, sRes, prRes, uRes, cRes, pRes, eRes, aRes, cmpRes, setRes] = await Promise.all([
        apiFetch('/admin/dashboard'),
        apiFetch('/admin/orders'),
        apiFetch('/admin/shops'),
        apiFetch('/admin/products'),
        apiFetch('/admin/users'),
        apiFetch('/admin/categories'),
        apiFetch('/admin/payouts'),
        apiFetch('/admin/expenses'),
        apiFetch('/admin/ads'),
        apiFetch('/admin/complaints'),
        apiFetch('/admin/settings'),
      ]);
      setDashboard(dRes);
      const ordList = oRes.orders || [];
      setOrders(ordList);
      setOrderDrafts(
        Object.fromEntries(
          ordList.map((o) => [
            o.id,
            {
              status: o.status,
              location_note: o.location_note || '',
              eta_minutes: o.eta_minutes ?? 25,
            },
          ])
        )
      );
      setShops(sRes.shops || []);
      const prodList = prRes.products || [];
      setProducts(prodList);
      setPriceDrafts(Object.fromEntries(prodList.map((p) => [p.id, String(p.price_inr)])));
      setUsers(uRes.users || []);
      setCategories(cRes.categories || []);
      setPayouts(pRes.payouts || []);
      setExpenses(eRes.expenses || []);
      setAds(aRes.ads || []);
      setComplaints(cmpRes.complaints || []);
      setSettings(setRes.settings);
    } catch (err) {
      showBanner('error', err.message || 'Could not load Super Admin data. Make sure the backend is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredShops = useMemo(() => {
    const q = shopSearch.trim().toLowerCase();
    return shops.filter((s) => {
      const townOk = shopTownFilter === 'All' || s.town === shopTownFilter;
      const searchOk =
        !q ||
        s.name?.toLowerCase().includes(q) ||
        s.category_name?.toLowerCase().includes(q) ||
        s.town?.toLowerCase().includes(q);
      return townOk && searchOk;
    });
  }, [shops, shopSearch, shopTownFilter]);

  const filteredProducts = useMemo(() => {
    if (productShopFilter === 'all') return products;
    return products.filter((p) => p.shop_id === productShopFilter);
  }, [products, productShopFilter]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const roleOk = userRoleFilter === 'all' || u.role === userRoleFilter;
      const searchOk =
        !q ||
        u.full_name?.toLowerCase().includes(q) ||
        u.mobile?.toLowerCase().includes(q) ||
        u.town?.toLowerCase().includes(q);
      return roleOk && searchOk;
    });
  }, [users, userSearch, userRoleFilter]);

  const runAction = async (fn, successMsg) => {
    try {
      await fn();
      if (successMsg) showBanner('success', successMsg);
      await loadAll(true);
    } catch (err) {
      showBanner('error', err.message || 'Action failed. Please try again.');
    }
  };

  // ORDER STATUS & LOCATION UPDATE
  const saveOrderStatus = (orderId) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;
    runAction(
      () =>
        apiFetch(`/admin/orders/${orderId}/status`, {
          method: 'PATCH',
          body: JSON.stringify({
            status: draft.status,
            location_note: draft.location_note,
            eta_minutes: Number(draft.eta_minutes || 0),
          }),
        }),
      'Order status and live location updated!'
    );
  };

  // ITEM / PRODUCT ACTIONS
  const addProduct = async (e) => {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProduct,
          price_inr: Number(newProduct.price_inr),
          stock_qty: Number(newProduct.stock_qty || 0),
        }),
      });
      setNewProduct({
        ...newProduct,
        name: '',
        name_kn: '',
        price_inr: '',
        description: '',
      });
    }, 'New item added to menu!');
  };

  const saveProductPrice = (p) => {
    const nextPrice = Number(priceDrafts[p.id]);
    if (Number.isNaN(nextPrice) || nextPrice < 0) {
      showBanner('error', 'Enter a valid price in ₹.');
      return;
    }
    runAction(
      () =>
        apiFetch(`/admin/products/${p.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ price_inr: nextPrice }),
        }),
      `Price updated for ${p.name} → ₹${nextPrice}.`
    );
  };

  const toggleProductAvailability = (p) =>
    runAction(
      () =>
        apiFetch(`/admin/products/${p.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_available: !p.is_available }),
        }),
      p.is_available ? `${p.name} marked Out of Stock.` : `${p.name} marked Available.`
    );

  const deleteProduct = (p) => {
    if (!window.confirm(`Delete "${p.name}"?`)) return;
    runAction(() => apiFetch(`/admin/products/${p.id}`, { method: 'DELETE' }), `${p.name} deleted.`);
  };

  // SHOP / HOTEL ACTIONS
  const addShop = async (e) => {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch('/admin/shops', {
        method: 'POST',
        body: JSON.stringify({
          ...newShop,
          delivery_fee: Number(newShop.delivery_fee || 0),
        }),
      });
      setNewShop({
        ...newShop,
        name: '',
        description: '',
      });
    }, 'New hotel/shop created!');
  };

  const updateShop = (id, patch, msg = 'Shop updated.') =>
    runAction(() => apiFetch(`/admin/shops/${id}`, { method: 'PATCH', body: JSON.stringify(patch) }), msg);

  const toggleUserActive = (u) =>
    runAction(
      () =>
        apiFetch(`/admin/users/${u.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: !u.is_active }),
        }),
      u.is_active ? `${u.full_name} suspended.` : `${u.full_name} activated.`
    );

  const addCategory = async (e) => {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch('/admin/categories', { method: 'POST', body: JSON.stringify(newCat) });
      setNewCat({ name_en: '', name_kn: '' });
    }, 'Category added.');
  };

  const toggleCategory = (c) =>
    runAction(
      () =>
        apiFetch(`/admin/categories/${c.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: !c.is_active }),
        }),
      c.is_active ? `${c.name_en} disabled.` : `${c.name_en} enabled.`
    );

  const markPayoutPaid = (id) =>
    runAction(() => apiFetch(`/admin/payouts/${id}/pay`, { method: 'PATCH' }), 'Payout marked as paid.');

  const addExpense = async (e) => {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch('/admin/expenses', {
        method: 'POST',
        body: JSON.stringify({ ...newExpense, amount_inr: Number(newExpense.amount_inr) }),
      });
      setNewExpense({ title: '', category: 'operations', amount_inr: '', notes: '' });
    }, 'Expense recorded.');
  };

  const addAd = async (e) => {
    e.preventDefault();
    await runAction(async () => {
      await apiFetch('/admin/ads', {
        method: 'POST',
        body: JSON.stringify({ ...newAd, monthly_fee_inr: Number(newAd.monthly_fee_inr) }),
      });
      setNewAd({ title: '', subtitle: '', town: 'Guledgudda', monthly_fee_inr: 799 });
    }, 'Advertisement published.');
  };

  const toggleAd = (ad) =>
    runAction(
      () =>
        apiFetch(`/admin/ads/${ad.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: !ad.is_active }),
        }),
      ad.is_active ? 'Ad paused.' : 'Ad activated.'
    );

  const resolveComplaint = (c) =>
    runAction(
      () =>
        apiFetch(`/admin/complaints/${c.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: 'resolved', admin_notes: 'Resolved by Super Admin' }),
        }),
      'Complaint marked resolved.'
    );

  const saveSettings = async (e) => {
    e.preventDefault();
    setSettingsMsg('');
    await runAction(async () => {
      await apiFetch('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({
          commission_rate_pct: Number(settings.commission_rate_pct),
          delivery_base_payout_inr: Number(settings.delivery_base_payout_inr),
          featured_listing_fee_inr: Number(settings.featured_listing_fee_inr),
          ad_banner_fee_inr: Number(settings.ad_banner_fee_inr),
        }),
      });
      setSettingsMsg('Platform settings saved.');
    }, 'Platform settings saved.');
  };

  if (loading && !dashboard) return <LoadingState />;

  if (!dashboard) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-600" />
        <h2 className="mt-3 text-lg font-extrabold text-slate-900">Unable to Load Super Admin Dashboard</h2>
        <p className="mt-1 text-sm text-slate-600">{banner.text || 'Check that the backend is running on port 5000.'}</p>
        <button
          type="button"
          onClick={() => loadAll()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Retry
        </button>
      </div>
    );
  }

  const { counts, sales, financials } = dashboard;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-900 p-5 text-white">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
            <ShieldCheck className="h-4 w-4" /> Owner & Order Manager Console
          </span>
          <h1 className="mt-1 text-2xl font-extrabold">TownKart — Super Admin</h1>
          <p className="text-xs text-slate-300">Managed by Krishna Ranganath Ganachari • Full Item, Price & Location Control</p>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => loadAll(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
          <div className="text-right text-xs">
            <p className="text-slate-400">Net Profit</p>
            <p className="text-2xl font-extrabold text-emerald-400">{formatINR(financials.net_profit_inr)}</p>
          </div>
        </div>
      </div>

      {banner.text && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold ${
            banner.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {banner.type === 'error' ? <AlertCircle className="h-4 w-4 shrink-0" /> : <CheckCircle2 className="h-4 w-4 shrink-0" />}
          <span>{banner.text}</span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Active Orders</p>
          <p className="mt-1 text-xl font-extrabold text-amber-700">{counts.active_orders ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Total Orders</p>
          <p className="mt-1 text-xl font-extrabold">{counts.total_orders}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Hotels / Shops</p>
          <p className="mt-1 text-xl font-extrabold">{counts.shops}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Menu Items</p>
          <p className="mt-1 text-xl font-extrabold">{counts.products ?? products.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Customers</p>
          <p className="mt-1 text-xl font-extrabold">{counts.customers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Monthly Sales</p>
          <p className="mt-1 text-xl font-extrabold text-brand-700">{formatINR(sales.monthly_inr)}</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-1">
        {[
          { id: 'orders', label: `Orders & Location (${orders.length})`, icon: MapPin },
          { id: 'items', label: `Items & Prices (${products.length})`, icon: UtensilsCrossed },
          { id: 'shops', label: `Hotels & Shops (${shops.length})`, icon: Store },
          { id: 'overview', label: 'Sales Report', icon: BarChart3 },
          { id: 'users', label: `Users (${users.length})`, icon: Users },
          { id: 'payouts', label: 'Payouts & Expenses', icon: Wallet },
          { id: 'categories', label: 'Categories', icon: Layers },
          { id: 'ads', label: 'Ads & Complaints', icon: Megaphone },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              tab === t.id ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {/* PHASE 2: ORDERS & LIVE LOCATION MANAGER */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.map((o) => {
            const draft = orderDrafts[o.id] || {
              status: o.status,
              location_note: o.location_note || '',
              eta_minutes: o.eta_minutes ?? 25,
            };
            return (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-extrabold text-slate-900">{o.order_number}</h3>
                      <StatusBadge status={o.status} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold uppercase text-slate-700">
                        {o.payment_method} ({o.payment_status})
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      <strong>{o.customer_name}</strong> ({o.customer_mobile}) • {o.shop_name} • {formatDateTime(o.created_at)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Address: {o.delivery_address}</p>
                    {o.customer_location_url && (
                      <a href={o.customer_location_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 rounded-lg bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100">📍 Open Customer GPS on Maps</a>
                    )}
                    <p className="mt-1 text-xs font-semibold text-slate-800">
                      Items: {o.items?.map((i) => `${i.product_name} × ${i.quantity}`).join(', ')}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-brand-700">{formatINR(o.total_inr)}</p>
                </div>

                {/* Location & Status Update Controls */}
                <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-12">
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setOrderDrafts({ ...orderDrafts, [o.id]: { ...draft, status: e.target.value } })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold sm:col-span-3"
                  >
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replaceAll('_', ' ')}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    placeholder="Location update (e.g., Near Bus Stand, arriving soon)"
                    value={draft.location_note}
                    onChange={(e) =>
                      setOrderDrafts({ ...orderDrafts, [o.id]: { ...draft, location_note: e.target.value } })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-5"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="ETA (mins)"
                    value={draft.eta_minutes}
                    onChange={(e) =>
                      setOrderDrafts({ ...orderDrafts, [o.id]: { ...draft, eta_minutes: e.target.value } })
                    }
                    className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => saveOrderStatus(o.id)}
                    className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white hover:bg-brand-800 sm:col-span-2"
                  >
                    Update Order
                  </button>
                </div>
              </div>
            );
          })}
          {orders.length === 0 && (
            <p className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No customer orders yet.
            </p>
          )}
        </div>
      )}

      {/* PHASE 1: ITEMS / MENU MANAGER (Idli, Puri, Prices, Images, Availability) */}
      {tab === 'items' && (
        <div className="space-y-6">
          <form onSubmit={addProduct} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <Plus className="h-4 w-4 text-brand-700" /> Add New Item (With Photo & Price)
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <select
                value={newProduct.shop_id}
                onChange={(e) => setNewProduct({ ...newProduct, shop_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {shops.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Item Name (e.g., Idli)"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Kannada Name (optional)"
                value={newProduct.name_kn}
                onChange={(e) => setNewProduct({ ...newProduct, name_kn: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Price (₹)"
                value={newProduct.price_inr}
                onChange={(e) => setNewProduct({ ...newProduct, price_inr: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Unit (e.g., 2 pcs / 1 plate)"
                value={newProduct.unit}
                onChange={(e) => setNewProduct({ ...newProduct, unit: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min="0"
                placeholder="Stock Qty"
                value={newProduct.stock_qty}
                onChange={(e) => setNewProduct({ ...newProduct, stock_qty: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Image URL (e.g., /images/idli.png)"
                value={newProduct.image_url}
                onChange={(e) => setNewProduct({ ...newProduct, image_url: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span>Built-in photos:</span>
              {['/images/idli.png', '/images/puri.png', '/images/dosa.png', '/images/hotel.png', '/images/kirana.png', '/images/vegetables.png', '/images/khana.png', '/images/medical.png'].map((img) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setNewProduct({ ...newProduct, image_url: img })}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-semibold hover:border-brand-600"
                >
                  {img.split('/').pop()}
                </button>
              ))}
            </div>
            <button type="submit" className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white hover:bg-brand-800">
              Add Item to Menu
            </button>
          </form>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Filter by Hotel/Shop:</span>
            <select
              value={productShopFilter}
              onChange={(e) => setProductShopFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
            >
              <option value="all">All Hotels & Shops</option>
              {shops.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredProducts.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                  {p.image_url ? (
                    <img src={p.image_url} alt={p.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-400">
                      <UtensilsCrossed className="h-6 w-6" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-slate-900">{p.name}</p>
                  <p className="truncate text-[11px] text-slate-500">
                    {p.shop_name} • {p.unit}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-slate-600">₹</span>
                      <input
                        type="number"
                        min="0"
                        value={priceDrafts[p.id] ?? p.price_inr}
                        onChange={(e) => setPriceDrafts({ ...priceDrafts, [p.id]: e.target.value })}
                        className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => saveProductPrice(p)}
                        className="rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Save
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleProductAvailability(p)}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                        p.is_available ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {p.is_available ? 'Available' : 'Out of Stock'}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteProduct(p)}
                      className="rounded-lg p-1 text-rose-600 hover:bg-rose-50"
                      title="Delete item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HOTELS & SHOPS */}
      {tab === 'shops' && (
        <div className="space-y-4">
          <form onSubmit={addShop} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <Plus className="h-4 w-4 text-brand-700" /> Add New Hotel / Shop
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <input
                type="text"
                required
                placeholder="Hotel / Shop Name"
                value={newShop.name}
                onChange={(e) => setNewShop({ ...newShop, name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <select
                value={newShop.category_id}
                onChange={(e) => setNewShop({ ...newShop, category_id: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name_en}
                  </option>
                ))}
              </select>
              <select
                value={newShop.town}
                onChange={(e) => setNewShop({ ...newShop, town: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
              >
                {TOWNS.map((tw) => (
                  <option key={tw} value={tw}>
                    {tw}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Photo URL (e.g., /images/hotel.png)"
                value={newShop.image_url}
                onChange={(e) => setNewShop({ ...newShop, image_url: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white">
              Add Hotel / Shop
            </button>
          </form>

          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={shopSearch}
                onChange={(e) => setShopSearch(e.target.value)}
                placeholder="Search hotel, shop, category..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-brand-600 focus:outline-none"
              />
            </div>
            <select
              value={shopTownFilter}
              onChange={(e) => setShopTownFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              <option value="All">All Towns</option>
              {TOWNS.map((tw) => (
                <option key={tw} value={tw}>
                  {tw}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3">
            {filteredShops.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-100">
                    {s.image_url ? (
                      <img src={s.image_url} alt={s.name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-slate-400">
                        <Store className="h-5 w-5" />
                      </div>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{s.name}</h4>
                    <p className="text-xs text-slate-500">
                      {s.town} • {s.category_name}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => updateShop(s.id, { is_open: !s.is_open }, `${s.name} marked ${s.is_open ? 'closed' : 'open'}.`)}
                    className={`rounded-lg px-3 py-1 font-bold ${
                      s.is_open ? 'bg-sky-100 text-sky-900' : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {s.is_open ? 'Open' : 'Closed'}
                  </button>
                  <button
                    type="button"
                    onClick={() => updateShop(s.id, { is_featured: !s.is_featured }, `Featured status updated for ${s.name}.`)}
                    className={`rounded-lg px-3 py-1 font-bold ${
                      s.is_featured ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {s.is_featured ? 'Featured ★' : 'Make Featured'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateShop(
                        s.id,
                        { is_approved: !s.is_approved },
                        s.is_approved ? `${s.name} hidden.` : `${s.name} visible to customers.`
                      )
                    }
                    className={`rounded-lg px-3 py-1 font-bold ${
                      s.is_approved ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {s.is_approved ? 'Visible (Hide)' : 'Hidden (Show)'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SALES REPORT */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold text-slate-500">Daily / Weekly / Monthly Sales</p>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Today:</span>
                  <strong>{formatINR(sales.daily_inr)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>7 Days:</span>
                  <strong>{formatINR(sales.weekly_inr)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>This Month:</span>
                  <strong>{formatINR(sales.monthly_inr)}</strong>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold text-slate-500">Revenue Streams</p>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Order Commissions:</span>
                  <strong>{formatINR(financials.commission_revenue_inr)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Subscriptions:</span>
                  <strong>{formatINR(financials.subscription_revenue_inr)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Promotional Ads:</span>
                  <strong>{formatINR(financials.ad_revenue_inr)}</strong>
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-bold text-slate-500">Expenses & Net</p>
              <div className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Delivery Payouts:</span>
                  <strong>{formatINR(financials.delivery_payouts_inr)}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Operating Expenses:</span>
                  <strong>{formatINR(financials.operating_expenses_inr)}</strong>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span>Net Profit:</span>
                  <strong>{formatINR(financials.net_profit_inr)}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="relative min-w-[200px] flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search name, mobile, town..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs focus:border-brand-600 focus:outline-none"
              />
            </div>
            <select
              value={userRoleFilter}
              onChange={(e) => setUserRoleFilter(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
            >
              <option value="all">All Roles</option>
              <option value="customer">Customers</option>
              <option value="delivery">Delivery Partners</option>
              <option value="admin">Super Admins</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-4">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2">Name</th>
                  <th className="py-2">Mobile</th>
                  <th className="py-2">Role</th>
                  <th className="py-2">Town</th>
                  <th className="py-2">Status</th>
                  <th className="py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2 font-bold">{u.full_name}</td>
                    <td className="py-2">{u.mobile}</td>
                    <td className="py-2 font-semibold uppercase">{u.role}</td>
                    <td className="py-2">{u.town}</td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-bold ${
                          u.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {u.is_active ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-2">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={() => toggleUserActive(u)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100"
                        >
                          {u.is_active ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PAYOUTS & EXPENSES */}
      {tab === 'payouts' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">Delivery Partner Payouts</h3>
            <div className="mt-3 space-y-2 text-xs">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3">
                  <div>
                    <p className="font-bold">
                      {p.partner_name} ({p.partner_mobile})
                    </p>
                    <p className="text-slate-500">
                      Order: {p.order_id} • {formatINR(p.amount_inr)}
                    </p>
                  </div>
                  {p.status === 'paid' ? (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">Paid</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => markPayoutPaid(p.id)}
                      className="rounded-lg bg-brand-700 px-3 py-1 font-bold text-white"
                    >
                      Mark Paid
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">Platform Expenses</h3>
            <form onSubmit={addExpense} className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Expense title"
                value={newExpense.title}
                onChange={(e) => setNewExpense({ ...newExpense, title: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Amount (₹)"
                value={newExpense.amount_inr}
                onChange={(e) => setNewExpense({ ...newExpense, amount_inr: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <button type="submit" className="rounded-xl bg-slate-900 py-2 text-xs font-bold text-white sm:col-span-3">
                Add Expense
              </button>
            </form>
            <div className="space-y-2 text-xs">
              {expenses.map((ex) => (
                <div key={ex.id} className="flex justify-between rounded-xl bg-slate-50 p-3">
                  <div>
                    <p className="font-bold">{ex.title}</p>
                    <p className="text-slate-500">{ex.incurred_date}</p>
                  </div>
                  <span className="font-extrabold text-rose-700">-{formatINR(ex.amount_inr)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <form onSubmit={addCategory} className="flex flex-wrap gap-2">
            <input
              type="text"
              required
              placeholder="Category Name (English)"
              value={newCat.name_en}
              onChange={(e) => setNewCat({ ...newCat, name_en: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Category Name (Kannada)"
              value={newCat.name_kn}
              onChange={(e) => setNewCat({ ...newCat, name_kn: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button type="submit" className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white">
              Add Category
            </button>
          </form>
          <div className="grid gap-2 sm:grid-cols-3 md:grid-cols-4">
            {categories.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs">
                <div>
                  <p className="font-bold text-slate-900">{c.name_en}</p>
                  <p className="text-slate-500">{c.name_kn}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleCategory(c)}
                  className={`rounded-lg px-2.5 py-1 font-bold ${
                    c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {c.is_active ? 'Active' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADS & COMPLAINTS */}
      {tab === 'ads' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">Promotional Advertisements</h3>
            <form onSubmit={addAd} className="space-y-2">
              <input
                type="text"
                required
                placeholder="Ad Headline"
                value={newAd.title}
                onChange={(e) => setNewAd({ ...newAd, title: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="text"
                placeholder="Subtitle"
                value={newAd.subtitle}
                onChange={(e) => setNewAd({ ...newAd, subtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newAd.town}
                  onChange={(e) => setNewAd({ ...newAd, town: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                >
                  {TOWNS.map((tw) => (
                    <option key={tw} value={tw}>
                      {tw}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="Monthly Fee (₹)"
                  value={newAd.monthly_fee_inr}
                  onChange={(e) => setNewAd({ ...newAd, monthly_fee_inr: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <button type="submit" className="w-full rounded-xl bg-brand-700 py-2 text-xs font-bold text-white">
                Publish Ad
              </button>
            </form>
            <div className="space-y-2 text-xs">
              {ads.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 p-3">
                  <div>
                    <p className="font-bold">{a.title}</p>
                    <p className="text-slate-600">
                      {a.town} • {formatINR(a.monthly_fee_inr)}/mo
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleAd(a)}
                    className={`rounded-lg px-2.5 py-1 font-bold ${
                      a.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {a.is_active ? 'Live' : 'Paused'}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-extrabold text-slate-900">Customer Complaints</h3>
            {complaints.map((c) => (
              <div key={c.id} className="rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{c.subject}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      c.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{c.description}</p>
                {c.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => resolveComplaint(c)}
                    className="mt-2 rounded-lg bg-slate-900 px-3 py-1 font-bold text-white"
                  >
                    Mark Resolved
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SETTINGS */}
      {tab === 'settings' && settings && (
        <form onSubmit={saveSettings} className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h3 className="text-base font-extrabold text-slate-900">Revenue & Commission Settings</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Order Commission Rate (%)</label>
              <input
                type="number"
                step="0.5"
                value={settings.commission_rate_pct}
                onChange={(e) => setSettings({ ...settings, commission_rate_pct: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Delivery Base Payout (₹)</label>
              <input
                type="number"
                value={settings.delivery_base_payout_inr}
                onChange={(e) => setSettings({ ...settings, delivery_base_payout_inr: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Featured Listing Fee (₹/mo)</label>
              <input
                type="number"
                value={settings.featured_listing_fee_inr}
                onChange={(e) => setSettings({ ...settings, featured_listing_fee_inr: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Ad Banner Fee (₹/mo)</label>
              <input
                type="number"
                value={settings.ad_banner_fee_inr}
                onChange={(e) => setSettings({ ...settings, ad_banner_fee_inr: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          {settingsMsg && <p className="text-xs font-bold text-brand-700">{settingsMsg}</p>}
          <button type="submit" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white">
            Save Platform Settings
          </button>
        </form>
      )}
    </div>
  );
}
