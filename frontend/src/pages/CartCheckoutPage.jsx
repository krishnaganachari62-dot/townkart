import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, MapPin, Clock, QrCode, Copy, CheckCircle2, X, Navigation, Phone } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';
import { formatINR } from '../utils/format';
import EmptyState from '../components/EmptyState';

const MERCHANT_UPI_ID = 'krishnaganachari62@okicici';
const MERCHANT_NAME = 'TownKart Guledgudd';
const PAYMENT_SECONDS = 120;

export default function CartCheckoutPage() {
  const { cart, subtotal, updateQty, clearCart } = useCart();
  const items = cart?.items || [];
  const shop = cart?.shop || null;
 const { user } = useAuth();
const isAuthenticated = Boolean(user);

  const navigate = useNavigate();

  const [fulfillmentType, setFulfillmentType] = useState('pickup');
  const [paymentMethod, setPaymentMethod] = useState('upi_online');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [customerPhone, setCustomerPhone] = useState(user?.mobile || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Live GPS location
  const [gps, setGps] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');

  // UPI QR modal state
  const [showQrModal, setShowQrModal] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(PAYMENT_SECONDS);
  const [utrRef, setUtrRef] = useState('');
  const [copied, setCopied] = useState(false);

  // Default to self pickup below ₹100; allow immediate delivery with ₹20 (<₹50) or ₹10 (₹50-₹99) fee
  useEffect(() => {
    if (subtotal < 100) {
      setFulfillmentType('pickup');
    } else if (shop?.delivery_available) {
      setFulfillmentType('delivery');
    }
  }, [subtotal, shop]);

  useEffect(() => {
    if (!showQrModal || secondsLeft <= 0) return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [showQrModal, secondsLeft]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <EmptyState
          title="Your cart is empty"
          subtitle="Browse TownKart stores and add items starting from ₹10."
          action={
            <Link to="/shops" className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800">
              Browse Shops
            </Link>
          }
        />
      </div>
    );
  }

  let deliveryFee = 0;
  if (fulfillmentType === 'delivery') {
    if (subtotal < 50) deliveryFee = 20;
    else if (subtotal < 100) deliveryFee = 10;
    else deliveryFee = Number(shop?.delivery_fee || 0);
  }
  const total = subtotal + deliveryFee;

  const upiUri = `upi://pay?pa=${encodeURIComponent(MERCHANT_UPI_ID)}&pn=${encodeURIComponent(
    MERCHANT_NAME
  )}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent('TownKart Order')}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(upiUri)}`;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const expired = secondsLeft === 0;

  const captureGps = () => {
    if (!navigator.geolocation) {
      setGpsError('GPS is not supported on this browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGps({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
        setGpsLoading(false);
      },
      () => {
        setGpsError('Location permission denied. Please allow GPS or enter your full address.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleCopyUpi = () => {
    navigator.clipboard?.writeText(MERCHANT_UPI_ID);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const submitOrderToBackend = async (extraNote = '') => {
    setSubmitting(true);
    setError('');
    try {
      const combinedNotes = [notes, extraNote].filter(Boolean).join(' | ');
      const res = await apiFetch('/customer/orders', {
        method: 'POST',
        body: JSON.stringify({
          shop_id: shop.id,
          fulfillment_type: fulfillmentType,
          payment_method: paymentMethod,
          delivery_address: fulfillmentType === 'delivery' ? deliveryAddress : 'Self Pickup at Shop',
          customer_phone: customerPhone,
          notes: combinedNotes,
          customer_lat: gps?.lat ?? null,
          customer_lng: gps?.lng ?? null,
          items: items.map((i) => ({ product_id: i.product.id, quantity: i.quantity })),
        }),
      });
      setShowQrModal(false);
      clearCart();
      navigate(`/orders/${res.order.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlaceOrder = (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    if (subtotal < 10) {
      setError('Minimum order amount is ₹10.');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(customerPhone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 5) {
      setError('Please enter your delivery address.');
      return;
    }
    setError('');
    if (paymentMethod === 'upi_online') {
      setSecondsLeft(PAYMENT_SECONDS);
      setUtrRef('');
      setShowQrModal(true);
    } else {
      submitOrderToBackend();
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6">
      <h1 className="text-xl font-extrabold text-slate-900">Your Cart & Checkout</h1>
      <p className="mt-0.5 text-xs text-slate-500">Ordering from {shop?.name}</p>

      <div className="mt-5 grid gap-6 lg:grid-cols-3">
        {/* Items */}
        <div className="space-y-3 lg:col-span-2">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
              {product.image_url && (
                <img src={product.image_url} alt={product.name} className="h-16 w-16 rounded-xl object-cover" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900">{product.name}</p>
                <p className="text-xs text-slate-500">{product.unit}</p>
                <p className="mt-0.5 text-sm font-extrabold text-brand-700">{formatINR(product.price_inr)}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateQty(product.id, -1)}
                  className="h-8 w-8 rounded-lg bg-slate-100 font-bold hover:bg-slate-200"
                >
                  −
                </button>
                <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                <button
                  type="button"
                  onClick={() => updateQty(product.id, 1)}
                  className="h-8 w-8 rounded-lg bg-slate-100 font-bold hover:bg-slate-200"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => updateQty(product.id, -quantity)}
                  className="ml-1 rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Checkout form */}
        <form onSubmit={handlePlaceOrder} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div>
            <p className="text-xs font-extrabold uppercase text-slate-500">Order Option</p>
            {subtotal < 100 && (
              <p className="mt-1 rounded-xl bg-amber-50 p-2 text-[11px] font-semibold text-amber-900">
                Below ₹100: <b>Self Pickup is FREE</b>. For immediate delivery: <b>₹20</b> (&lt;₹50) or <b>₹10</b> (₹50–₹99).
              </p>
            )}
            <div className="mt-2 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  fulfillmentType === 'pickup'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Self Pickup (₹0)
              </button>
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  fulfillmentType === 'delivery'
                    ? 'border-brand-600 bg-brand-50 text-brand-700'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                {subtotal < 50 ? 'Delivery (₹20)' : subtotal < 100 ? 'Delivery (₹10)' : 'Home Delivery'}
              </button>
            </div>
          </div>

          {fulfillmentType === 'delivery' && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-700">Delivery Address</label>
              <textarea
                rows={2}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="House number, street, landmark..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={captureGps}
                disabled={gpsLoading}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700 hover:bg-sky-100"
              >
                <Navigation className="h-3.5 w-3.5" />
                {gpsLoading ? 'Getting live GPS...' : gps ? 'GPS Location Captured ✓' : 'Share Live GPS Location'}
              </button>
              {gps && (
                <a
                  href={`https://www.google.com/maps?q=${gps.lat},${gps.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:underline"
                >
                  <MapPin className="h-3 w-3" /> {gps.lat}, {gps.lng} (View on Map)
                </a>
              )}
              {gpsError && <p className="text-[11px] text-rose-600">{gpsError}</p>}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700">Mobile Number</label>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="10-digit mobile number"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <p className="text-xs font-bold text-slate-700">Payment Method</p>
            <div className="mt-1.5 space-y-1.5 text-xs">
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5">
                <input
                  type="radio"
                  name="pay"
                  checked={paymentMethod === 'upi_online'}
                  onChange={() => setPaymentMethod('upi_online')}
                />
                <span className="font-bold">UPI QR Code (2 min timer)</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5">
                <input
                  type="radio"
                  name="pay"
                  checked={paymentMethod === 'cod'}
                  onChange={() => setPaymentMethod('cod')}
                />
                <span className="font-semibold">Cash on Delivery</span>
              </label>
              <label className="flex items-center gap-2 rounded-xl border border-slate-200 p-2.5">
                <input
                  type="radio"
                  name="pay"
                  checked={paymentMethod === 'pay_at_shop'}
                  onChange={() => setPaymentMethod('pay_at_shop')}
                />
                <span className="font-semibold">Pay at Shop (Self Pickup)</span>
              </label>
            </div>
          </div>

          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Special note (optional)"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs focus:border-brand-600 focus:outline-none"
          />

          <div className="space-y-1 border-t border-slate-200 pt-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal</span>
              <span className="font-semibold">{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Delivery Charge</span>
              <span className="font-semibold">{deliveryFee === 0 ? 'FREE' : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between pt-1 text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span className="text-brand-700">{formatINR(total)}</span>
            </div>
          </div>

          {error && <p className="rounded-xl bg-rose-50 p-2 text-xs font-bold text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 py-3 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-50"
          >
            <ShoppingBag className="h-4 w-4" />
            {paymentMethod === 'upi_online' ? `Pay ${formatINR(total)} via UPI QR` : `Place Order (${formatINR(total)})`}
          </button>

          <a
            href="tel:+918105682862"
            className="inline-flex w-full items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <Phone className="h-3.5 w-3.5" /> Need help? Call 8105682862
          </a>
        </form>
      </div>

      {/* UPI QR Modal with 2:00 timer */}
      {showQrModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-2xl">
            <button
              type="button"
              onClick={() => setShowQrModal(false)}
              className="absolute right-4 top-4 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
              <QrCode className="h-6 w-6" />
            </div>
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">Scan & Pay via UPI</h2>
            <p className="text-xs text-slate-500">{MERCHANT_NAME}</p>

            <div
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-extrabold ${
                expired
                  ? 'bg-rose-100 text-rose-700'
                  : secondsLeft <= 30
                  ? 'bg-amber-100 text-amber-800'
                  : 'bg-emerald-100 text-emerald-800'
              }`}
            >
              <Clock className="h-4 w-4" />
              {expired ? 'Time Expired (00:00)' : `Pay within ${mm}:${ss}`}
            </div>

            {!expired ? (
              <>
                <div className="mx-auto mt-4 w-fit rounded-2xl border-2 border-brand-200 bg-white p-3 shadow-sm">
                  <img src={qrUrl} alt="TownKart UPI QR Code" className="h-48 w-48" />
                </div>

                <p className="mt-3 text-2xl font-extrabold text-brand-700">{formatINR(total)}</p>

                <div className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-mono font-bold text-slate-700">{MERCHANT_UPI_ID}</span>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 font-bold text-brand-700 shadow-sm hover:bg-brand-50"
                  >
                    {copied ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>

                <input
                  type="text"
                  value={utrRef}
                  onChange={(e) => setUtrRef(e.target.value)}
                  placeholder="UTR / Transaction Ref # (optional)"
                  className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-center text-xs focus:border-brand-600 focus:outline-none"
                />

                {error && <p className="mt-2 text-xs font-bold text-rose-600">{error}</p>}

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => submitOrderToBackend(utrRef ? `UPI UTR: ${utrRef}` : 'UPI QR Payment Confirmed')}
                  className="mt-4 w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {submitting ? 'Confirming Order...' : 'I Have Paid — Place Order'}
                </button>
              </>
            ) : (
              <div className="mt-5 space-y-3">
                <p className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-800">
                  The 2-minute payment window expired. Your order was not placed.
                </p>
                <button
                  type="button"
                  onClick={() => setSecondsLeft(PAYMENT_SECONDS)}
                  className="w-full rounded-xl bg-brand-700 py-2.5 text-sm font-bold text-white hover:bg-brand-800"
                >
                  Retry Payment (New 2:00 Timer)
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
