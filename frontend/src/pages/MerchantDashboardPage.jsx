import React, { useEffect, useState } from 'react';
import { Store, Package, ClipboardList, Plus, Trash2, Check, X } from 'lucide-react';
import { apiFetch } from '../services/api';
import { formatINR, formatDateTime } from '../utils/format';
import { AVAILABLE_TOWNS } from '../context/LocationContext';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function MerchantDashboardPage() {
  const [tab, setTab] = useState('orders');
  const [shops, setShops] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [sales, setSales] = useState(null);
  const [partners, setPartners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  // New Product Form
  const [newProd, setNewProd] = useState({
    name: '',
    name_kn: '',
    price_inr: '',
    unit: '1 kg',
    stock_qty: 20,
    description: '',
  });

  // Shop Form (create or edit first shop)
  const [shopForm, setShopForm] = useState({
    name: '',
    category_id: '',
    description: '',
    town: 'Guledgudda',
    area: '',
    address: '',
    phone: '',
    opening_hours: '08:00 AM - 09:00 PM',
    is_open: true,
    delivery_available: true,
    pickup_available: true,
    delivery_fee: 20,
    min_order_amount: 50,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sRes, pRes, oRes, salesRes, dpRes, catRes] = await Promise.all([
        apiFetch('/merchant/shops'),
        apiFetch('/merchant/products'),
        apiFetch('/merchant/orders'),
        apiFetch('/merchant/sales'),
        apiFetch('/merchant/delivery-partners'),
        apiFetch('/public/categories'),
      ]);
      setShops(sRes.shops || []);
      setProducts(pRes.products || []);
      setOrders(oRes.orders || []);
      setSales(salesRes);
      setPartners(dpRes.delivery_partners || []);
      setCategories(catRes.categories || []);

      if (sRes.shops?.length > 0) {
        const s = sRes.shops[0];
        setShopForm({
          name: s.name,
          category_id: s.category_id,
          description: s.description || '',
          town: s.town,
          area: s.area || '',
          address: s.address,
          phone: s.phone,
          opening_hours: s.opening_hours || '08:00 AM - 09:00 PM',
          is_open: s.is_open,
          delivery_available: s.delivery_available,
          pickup_available: s.pickup_available,
          delivery_fee: s.delivery_fee,
          min_order_amount: s.min_order_amount,
        });
      } else if (catRes.categories?.length > 0) {
        setShopForm((prev) => ({ ...prev, category_id: catRes.categories[0].id }));
      }
    } catch (err) {
      setMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleOrderStatus = async (orderId, status, extra = {}) => {
    try {
      await apiFetch(`/merchant/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, ...extra }),
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      await apiFetch('/merchant/products', {
        method: 'POST',
        body: JSON.stringify({
          ...newProd,
          shop_id: shops[0]?.id,
          price_inr: Number(newProd.price_inr),
          stock_qty: Number(newProd.stock_qty),
        }),
      });
      setNewProd({ name: '', name_kn: '', price_inr: '', unit: '1 kg', stock_qty: 20, description: '' });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleToggleProduct = async (prod) => {
    await apiFetch(`/merchant/products/${prod.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_available: !prod.is_available }),
    });
    loadAll();
  };

  const handleUpdateStockPrice = async (prod, field, value) => {
    await apiFetch(`/merchant/products/${prod.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ [field]: Number(value) }),
    });
    loadAll();
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    await apiFetch(`/merchant/products/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const handleSaveShop = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      const payload = {
        ...shopForm,
        delivery_fee: Number(shopForm.delivery_fee),
        min_order_amount: Number(shopForm.min_order_amount),
      };
      if (shops.length > 0) {
        await apiFetch(`/merchant/shops/${shops[0].id}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setMsg('Shop profile updated.');
      } else {
        await apiFetch('/merchant/shops', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMsg('Shop created! Pending Super Admin approval.');
      }
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  };

  if (loading) return <LoadingState />;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Merchant Panel</h1>
          <p className="text-xs text-slate-500">
            {shops[0] ? `${shops[0].name} (${shops[0].town})` : 'Set up your shop profile to start selling'}
          </p>
        </div>
        {shops[0] && !shops[0].is_approved && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            Pending Super Admin Approval
          </span>
        )}
      </div>

      {/* Sales KPIs */}
      {sales && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Today's Sales</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{formatINR(sales.daily_sales_inr)}</p>
            <p className="text-[11px] text-slate-500">{sales.daily_orders} completed</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Monthly Sales</p>
            <p className="mt-1 text-xl font-extrabold text-brand-700">{formatINR(sales.monthly_sales_inr)}</p>
            <p className="text-[11px] text-slate-500">{sales.monthly_orders} completed</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Pending Orders</p>
            <p className="mt-1 text-xl font-extrabold text-amber-600">{sales.pending_orders}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold text-slate-500">Platform Commission</p>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{formatINR(sales.total_commission_inr)}</p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { id: 'orders', label: `Orders (${orders.length})`, icon: ClipboardList },
          { id: 'products', label: `Products (${products.length})`, icon: Package },
          { id: 'shop', label: 'Shop Profile', icon: Store },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm font-bold transition ${
              tab === t.id
                ? 'border-brand-700 text-brand-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <EmptyState title="No orders received yet" />
          ) : (
            orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-extrabold text-slate-900">{o.order_number}</span>
                    <span className="ml-2 text-xs text-slate-500">
                      {o.customer_name} ({o.customer_phone}) • {o.fulfillment_type.toUpperCase()}
                    </span>
                    <p className="text-[11px] text-slate-400">{formatDateTime(o.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-slate-900">{formatINR(o.total_inr)}</span>
                    <StatusBadge status={o.status} />
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                  {o.items?.map((i, idx) => (
                    <div key={idx} className="flex justify-between">
                      <span>{i.product_name} × {i.quantity}</span>
                      <span>{formatINR(i.line_total_inr)}</span>
                    </div>
                  ))}
                  {o.delivery_address && <p className="mt-2 text-slate-500">Address: {o.delivery_address}</p>}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {o.status === 'PLACED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(o.id, 'ACCEPTED')}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Check className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOrderStatus(o.id, 'REJECTED', { rejected_reason: 'Out of stock' })}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700"
                      >
                        <X className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {o.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      onClick={() => handleOrderStatus(o.id, 'PREPARING')}
                      className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950"
                    >
                      Mark Preparing
                    </button>
                  )}
                  {o.status === 'PREPARING' && o.fulfillment_type === 'pickup' && (
                    <button
                      type="button"
                      onClick={() => handleOrderStatus(o.id, 'READY_FOR_PICKUP')}
                      className="rounded-lg bg-purple-700 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Ready for Pickup
                    </button>
                  )}
                  {o.status === 'READY_FOR_PICKUP' && (
                    <button
                      type="button"
                      onClick={() => handleOrderStatus(o.id, 'PICKED_UP')}
                      className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      Mark Picked Up
                    </button>
                  )}
                  {['ACCEPTED', 'PREPARING'].includes(o.status) && o.fulfillment_type === 'delivery' && (
                    <div className="flex items-center gap-2">
                      <select
                        value={o.delivery_partner_id || ''}
                        onChange={(e) =>
                          handleOrderStatus(o.id, 'OUT_FOR_DELIVERY', {
                            delivery_partner_id: e.target.value || null,
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold"
                      >
                        <option value="">Assign & Dispatch Delivery...</option>
                        {partners.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.full_name} ({p.town})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Products Tab */}
      {tab === 'products' && (
        <div className="space-y-6">
          <form onSubmit={handleAddProduct} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <Plus className="h-4 w-4 text-brand-700" /> Add New Product
            </h3>
            <div className="mt-3 grid gap-3 sm:grid-cols-5">
              <input
                type="text"
                required
                placeholder="Product Name (EN)"
                value={newProd.name}
                onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Name in Kannada (Optional)"
                value={newProd.name_kn}
                onChange={(e) => setNewProd({ ...newProd, name_kn: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min="1"
                placeholder="Price (₹)"
                value={newProd.price_inr}
                onChange={(e) => setNewProd({ ...newProd, price_inr: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="number"
                required
                min="0"
                placeholder="Stock"
                value={newProd.stock_qty}
                onChange={(e) => setNewProd({ ...newProd, stock_qty: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="Unit (e.g., 1 kg, 1 piece)"
                value={newProd.unit}
                onChange={(e) => setNewProd({ ...newProd, unit: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                type="text"
                placeholder="Short description"
                value={newProd.description}
                onChange={(e) => setNewProd({ ...newProd, description: e.target.value })}
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="rounded-xl bg-brand-700 px-5 py-2 text-xs font-bold text-white hover:bg-brand-800"
              >
                Add Product
              </button>
            </div>
          </form>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <div key={p.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900">{p.name}</h4>
                    <p className="text-xs text-slate-500">{p.unit}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteProduct(p.id)}
                    className="text-slate-400 hover:text-rose-600"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <label className="block">
                    <span className="text-slate-500">Price (₹)</span>
                    <input
                      type="number"
                      defaultValue={p.price_inr}
                      onBlur={(e) => handleUpdateStockPrice(p, 'price_inr', e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1 font-bold"
                    />
                  </label>
                  <label className="block">
                    <span className="text-slate-500">Stock</span>
                    <input
                      type="number"
                      defaultValue={p.stock_qty}
                      onBlur={(e) => handleUpdateStockPrice(p, 'stock_qty', e.target.value)}
                      className="mt-0.5 w-full rounded-lg border border-slate-200 px-2 py-1 font-bold"
                    />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleProduct(p)}
                  className={`mt-3 w-full rounded-lg py-1.5 text-xs font-bold ${
                    p.is_available ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {p.is_available ? 'Available (Click to Pause)' : 'Paused (Click to Enable)'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Shop Profile Tab */}
      {tab === 'shop' && (
        <form onSubmit={handleSaveShop} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-extrabold text-slate-900">Shop & Delivery Options</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Shop Name</label>
              <input
                type="text"
                required
                value={shopForm.name}
                onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Category</label>
              <select
                value={shopForm.category_id}
                onChange={(e) => setShopForm({ ...shopForm, category_id: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name_en}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Town</label>
              <select
                value={shopForm.town}
                onChange={(e) => setShopForm({ ...shopForm, town: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                {AVAILABLE_TOWNS.filter((t) => t !== 'All').map((tw) => (
                  <option key={tw} value={tw}>{tw}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Phone</label>
              <input
                type="tel"
                required
                value={shopForm.phone}
                onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Delivery Fee (₹)</label>
              <input
                type="number"
                min="0"
                value={shopForm.delivery_fee}
                onChange={(e) => setShopForm({ ...shopForm, delivery_fee: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Min Order (₹)</label>
              <input
                type="number"
                min="0"
                value={shopForm.min_order_amount}
                onChange={(e) => setShopForm({ ...shopForm, min_order_amount: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Full Address</label>
            <input
              type="text"
              required
              value={shopForm.address}
              onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-sm">
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={shopForm.is_open}
                onChange={(e) => setShopForm({ ...shopForm, is_open: e.target.checked })}
              />
              Shop is Open
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={shopForm.delivery_available}
                onChange={(e) => setShopForm({ ...shopForm, delivery_available: e.target.checked })}
              />
              Offer Delivery
            </label>
            <label className="flex items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={shopForm.pickup_available}
                onChange={(e) => setShopForm({ ...shopForm, pickup_available: e.target.checked })}
              />
              Offer Self-Pickup
            </label>
          </div>

          {msg && <p className="text-xs font-semibold text-brand-700">{msg}</p>}

          <button
            type="submit"
            className="rounded-xl bg-brand-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-brand-800"
          >
            Save Shop Profile
          </button>
        </form>
      )}
    </div>
  );
}
