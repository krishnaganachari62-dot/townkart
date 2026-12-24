import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, Truck, ShoppingBag, Info } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../services/api';
import { formatINR } from '../utils/format';
import EmptyState from '../components/EmptyState';

export default function CartCheckoutPage() {
  const { cart, updateQty, clearCart, subtotal } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const defaultFulfillment = cart.shop?.delivery_available ? 'delivery' : 'pickup';
  const [fulfillmentType, setFulfillmentType] = useState(defaultFulfillment);
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [address, setAddress] = useState(user?.address || '');
  const [phone, setPhone] = useState(user?.mobile || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!cart.shop || cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <EmptyState
          title="Your cart is empty"
          subtitle="Browse local shops in Guledgudda and add items to place an order."
          action={
            <Link
              to="/shops"
              className="rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-800"
            >
              Browse Shops
            </Link>
          }
        />
      </div>
    );
  }

  const deliveryFee = fulfillmentType === 'delivery' ? Number(cart.shop.delivery_fee || 0) : 0;
  const total = subtotal + deliveryFee;

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch('/customer/orders', {
        method: 'POST',
        body: JSON.stringify({
          shop_id: cart.shop.id,
          fulfillment_type: fulfillmentType,
          payment_method: paymentMethod,
          delivery_address: fulfillmentType === 'delivery' ? address : 'Self Pickup at Shop',
          customer_phone: phone,
          notes,
          items: cart.items.map((i) => ({
            product_id: i.product.id,
            quantity: i.quantity,
          })),
        }),
      });
      clearCart();
      navigate(`/orders/${res.order.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Checkout</h1>
          <p className="text-sm text-slate-500">Ordering from {cart.shop.name}</p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear Cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Items List */}
        <div className="space-y-3 lg:col-span-3">
          {cart.items.map(({ product, quantity }) => (
            <div
              key={product.id}
              className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
            >
              <div>
                <h3 className="font-bold text-slate-900">{product.name}</h3>
                <p className="text-xs text-slate-500">
                  {formatINR(product.price_inr)} × {quantity}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1">
                  <button
                    type="button"
                    onClick={() => updateQty(product.id, -1)}
                    className="p-1 text-slate-600 hover:text-slate-900"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[20px] text-center text-xs font-bold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateQty(product.id, 1)}
                    className="p-1 text-slate-600 hover:text-slate-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <span className="min-w-[72px] text-right font-extrabold text-slate-900">
                  {formatINR(Number(product.price_inr) * quantity)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Order Form */}
        <form
          onSubmit={handlePlaceOrder}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2"
        >
          <div>
            <label className="block text-xs font-bold uppercase tracking-wide text-slate-500">
              Fulfillment Method
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {cart.shop.delivery_available && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                    fulfillmentType === 'delivery'
                      ? 'border-brand-700 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <Truck className="h-4 w-4" /> Delivery
                </button>
              )}
              {cart.shop.pickup_available && (
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-bold ${
                    fulfillmentType === 'pickup'
                      ? 'border-brand-700 bg-brand-50 text-brand-800'
                      : 'border-slate-200 text-slate-600'
                  }`}
                >
                  <ShoppingBag className="h-4 w-4" /> Self Pickup
                </button>
              )}
            </div>
          </div>

          {fulfillmentType === 'delivery' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Delivery Address</label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no, street, landmark in Guledgudda..."
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm focus:border-brand-600 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Contact Mobile (10 digits)</label>
            <input
              type="tel"
              required
              pattern="[6-9][0-9]{9}"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9900000002"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none"
            >
              <option value="cod">Cash on Delivery (COD)</option>
              <option value="pay_at_shop">Pay at Shop (Pickup)</option>
              <option value="upi_demo">UPI / Online (Demo Simulation Only)</option>
            </select>
            {paymentMethod === 'upi_demo' && (
              <p className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-700">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Online payment gateway (Razorpay/UPI) is not live yet; this marks the order as demo-paid.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Order Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special instructions..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? 'Free' : formatINR(deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900">
              <span>Total</span>
              <span>{formatINR(total)}</span>
            </div>
          </div>

          {error && <p className="rounded-xl bg-rose-50 p-2.5 text-xs font-medium text-rose-700">{error}</p>}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand-700 py-3 text-sm font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
          >
            {submitting ? 'Placing Order...' : user ? `Place Order (${formatINR(total)})` : 'Login to Place Order'}
          </button>
        </form>
      </div>
    </div>
  );
}
