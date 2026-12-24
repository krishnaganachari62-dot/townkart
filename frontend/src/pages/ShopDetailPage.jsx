import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Phone, Clock, Truck, ShoppingBag, ShoppingCart, ArrowLeft } from 'lucide-react';
import { apiFetch } from '../services/api';
import { useCart } from '../context/CartContext';
import { formatINR } from '../utils/format';
import ProductCard from '../components/ProductCard';
import LoadingState from '../components/LoadingState';
import EmptyState from '../components/EmptyState';

export default function ShopDetailPage() {
  const { id } = useParams();
  const { cart, addItem, updateQty, itemCount, subtotal } = useCart();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/public/shops/${id}`)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <LoadingState />;
  if (error || !shop) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <EmptyState title="Shop unavailable" subtitle={error || 'This shop could not be found.'} />
      </div>
    );
  }

  const qtyMap = Object.fromEntries(cart.items.map((i) => [i.product.id, i.quantity]));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 pb-28">
      <Link to="/shops" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand-700">
        <ArrowLeft className="h-4 w-4" /> Back to Shops
      </Link>

      {/* Shop / Hotel Header with Photo Banner */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        {shop.image_url && (
          <div className="h-52 w-full overflow-hidden bg-slate-100 sm:h-64">
            <img src={shop.image_url} alt={shop.name} className="h-full w-full object-cover" />
          </div>
        )}

        <div className="p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                {shop.category && (
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
                    {shop.category.name_en}
                  </span>
                )}
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    shop.is_open ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {shop.is_open ? 'Open Now' : 'Currently Closed'}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900">{shop.name}</h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{shop.description}</p>
            </div>

            <a
              href={`tel:${shop.phone}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
            >
              <Phone className="h-4 w-4 text-brand-700" />
              Call {shop.phone}
            </a>
          </div>

          <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs text-slate-600">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand-700" />
              {shop.address}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-brand-700" />
              {shop.opening_hours}
            </span>
            {shop.delivery_available && (
              <span className="flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-brand-700" />
                Delivery: {Number(shop.delivery_fee) === 0 ? 'Free' : formatINR(shop.delivery_fee)}
              </span>
            )}
            {shop.pickup_available && (
              <span className="flex items-center gap-1.5">
                <ShoppingBag className="h-4 w-4 text-brand-700" />
                Self-Pickup Available
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Items with Images Grid */}
      <div>
        <h2 className="mb-4 text-lg font-extrabold text-slate-900">
          Menu & Items ({products.length})
        </h2>
        {products.length === 0 ? (
          <EmptyState title="No items listed yet" subtitle="Super Admin has not added items to this shop yet." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {products.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                qtyInCart={qtyMap[product.id] || 0}
                onAdd={(p) => addItem(shop, p)}
                onUpdateQty={updateQty}
                shopOpen={shop.is_open}
              />
            ))}
          </div>
        )}
      </div>

      {/* Floating Cart Bar */}
      {itemCount > 0 && (
        <div className="fixed bottom-16 left-4 right-4 z-30 mx-auto max-w-3xl md:bottom-6">
          <Link
            to="/cart"
            className="flex items-center justify-between rounded-2xl bg-brand-700 px-5 py-3.5 text-white shadow-xl transition hover:bg-brand-800"
          >
            <div className="flex items-center gap-3">
              <ShoppingCart className="h-5 w-5" />
              <div>
                <p className="text-sm font-bold">{itemCount} item(s) in cart</p>
                <p className="text-xs text-orange-100">{cart.shop?.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-extrabold">{formatINR(subtotal)}</p>
              <p className="text-[11px] font-semibold text-amber-200">Proceed to Pay →</p>
            </div>
          </Link>
        </div>
      )}
    </div>
  );
}
