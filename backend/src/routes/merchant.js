import express from 'express';
import { z } from 'zod';
import { store, newId } from '../db/store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canMerchantTransition } from '../utils/orderLifecycle.js';

const router = express.Router();
router.use(requireAuth, requireRole('merchant', 'admin'));

const shopSchema = z.object({
  name: z.string().min(2).max(120),
  category_id: z.string().min(1),
  description: z.string().max(400).optional().default(''),
  town: z.string().min(2).default('Guledgudda'),
  area: z.string().max(100).optional().default(''),
  address: z.string().min(5).max(250),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit phone required'),
  opening_hours: z.string().max(60).optional().default('08:00 AM - 09:00 PM'),
  is_open: z.boolean().optional().default(true),
  delivery_available: z.boolean().optional().default(true),
  pickup_available: z.boolean().optional().default(true),
  delivery_fee: z.number().min(0).max(500).optional().default(20),
  min_order_amount: z.number().min(0).max(5000).optional().default(50),
});

const productSchema = z.object({
  shop_id: z.string().min(1).optional(),
  name: z.string().min(2).max(120),
  name_kn: z.string().max(120).optional().default(''),
  description: z.string().max(300).optional().default(''),
  price_inr: z.number().min(1).max(1000000),
  unit: z.string().min(1).max(40).default('1 unit'),
  stock_qty: z.number().int().min(0).max(100000).default(10),
  is_available: z.boolean().optional().default(true),
  image_url: z.string().max(500).optional().default(''),
});

const updateOrderStatusSchema = z.object({
  status: z.enum([
    'ACCEPTED',
    'REJECTED',
    'PREPARING',
    'READY_FOR_PICKUP',
    'OUT_FOR_DELIVERY',
    'PICKED_UP',
    'DELIVERED',
  ]),
  rejected_reason: z.string().max(250).optional().default(''),
  delivery_partner_id: z.string().nullable().optional(),
  eta_minutes: z.number().int().min(5).max(240).optional(),
});

async function getOwnedShops(user) {
  const shops = await store.getAll('shops');
  return user.role === 'admin' ? shops : shops.filter((s) => s.owner_id === user.id);
}

router.get('/shops', async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    res.json({ shops: owned });
  } catch (err) {
    next(err);
  }
});

router.post('/shops', validateBody(shopSchema), async (req, res, next) => {
  try {
    const shop = {
      id: newId('shop'),
      owner_id: req.user.id,
      ...req.body,
      is_approved: req.user.role === 'admin', // New merchant shops await Super Admin approval
      is_featured: false,
      rating: 4.5,
      subscription_plan: 'free',
      subscription_status: 'trial',
      subscription_expires_at: new Date(Date.now() + 14 * 86400 * 1000).toISOString(),
      created_at: new Date().toISOString(),
    };
    await store.insert('shops', shop);
    res.status(201).json({ shop });
  } catch (err) {
    next(err);
  }
});

router.patch('/shops/:id', validateBody(shopSchema.partial()), async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const target = owned.find((s) => s.id === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Shop not found or access denied.' });
    }
    const updated = await store.update('shops', target.id, req.body);
    res.json({ shop: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const products = await store.getAll('products');
    res.json({ products: products.filter((p) => ownedIds.has(p.shop_id)) });
  } catch (err) {
    next(err);
  }
});

router.post('/products', validateBody(productSchema), async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    if (owned.length === 0) {
      return res.status(400).json({ error: 'Create a shop profile first before adding products.' });
    }
    const shopId = req.body.shop_id && owned.some((s) => s.id === req.body.shop_id)
      ? req.body.shop_id
      : owned[0].id;

    const product = {
      id: newId('prod'),
      shop_id: shopId,
      name: req.body.name,
      name_kn: req.body.name_kn || '',
      description: req.body.description || '',
      price_inr: req.body.price_inr,
      unit: req.body.unit,
      stock_qty: req.body.stock_qty,
      is_available: req.body.is_available,
      image_url: req.body.image_url || '',
      created_at: new Date().toISOString(),
    };
    await store.insert('products', product);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

router.patch('/products/:id', validateBody(productSchema.partial()), async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const product = await store.findOne('products', (p) => p.id === req.params.id);
    if (!product || !ownedIds.has(product.shop_id)) {
      return res.status(404).json({ error: 'Product not found or access denied.' });
    }
    const updated = await store.update('products', product.id, req.body);
    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const product = await store.findOne('products', (p) => p.id === req.params.id);
    if (!product || !ownedIds.has(product.shop_id)) {
      return res.status(404).json({ error: 'Product not found or access denied.' });
    }
    await store.remove('products', product.id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

router.get('/delivery-partners', async (_req, res, next) => {
  try {
    const users = await store.getAll('users');
    const partners = users
      .filter((u) => u.role === 'delivery' && u.is_active)
      .map((u) => ({ id: u.id, full_name: u.full_name, mobile: u.mobile, town: u.town }));
    res.json({ delivery_partners: partners });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const [orders, users] = await Promise.all([store.getAll('orders'), store.getAll('users')]);
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const myOrders = orders
      .filter((o) => ownedIds.has(o.shop_id))
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((o) => {
        const cust = userMap[o.customer_id];
        const dp = o.delivery_partner_id ? userMap[o.delivery_partner_id] : null;
        return {
          ...o,
          customer_name: cust?.full_name || 'Customer',
          delivery_partner: dp ? { id: dp.id, full_name: dp.full_name, mobile: dp.mobile } : null,
        };
      });
    res.json({ orders: myOrders });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', validateBody(updateOrderStatusSchema), async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const order = await store.findOne('orders', (o) => o.id === req.params.id);
    if (!order || !ownedIds.has(order.shop_id)) {
      return res.status(404).json({ error: 'Order not found or access denied.' });
    }

    const { status, rejected_reason, delivery_partner_id, eta_minutes } = req.body;
    if (!canMerchantTransition(order.status, status, order.fulfillment_type)) {
      return res.status(400).json({
        error: `Cannot move order from ${order.status} to ${status} for ${order.fulfillment_type}.`,
      });
    }

    const patch = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (rejected_reason) patch.rejected_reason = rejected_reason;
    if (delivery_partner_id !== undefined) patch.delivery_partner_id = delivery_partner_id;
    if (eta_minutes !== undefined) patch.eta_minutes = eta_minutes;
    if (status === 'DELIVERED' || status === 'PICKED_UP') {
      patch.payment_status = 'paid';
    }

    const updated = await store.update('orders', order.id, patch);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/sales', async (req, res, next) => {
  try {
    const owned = await getOwnedShops(req.user);
    const ownedIds = new Set(owned.map((s) => s.id));
    const orders = await store.getAll('orders');
    const shopOrders = orders.filter((o) => ownedIds.has(o.shop_id));

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const monthStr = now.toISOString().slice(0, 7);

    const completed = shopOrders.filter((o) => o.status === 'DELIVERED' || o.status === 'PICKED_UP');
    const dailyCompleted = completed.filter((o) => o.created_at.slice(0, 10) === todayStr);
    const monthlyCompleted = completed.filter((o) => o.created_at.slice(0, 7) === monthStr);

    const sum = (arr, key) => arr.reduce((acc, o) => acc + Number(o[key] || 0), 0);

    res.json({
      daily_sales_inr: sum(dailyCompleted, 'subtotal_inr'),
      daily_orders: dailyCompleted.length,
      monthly_sales_inr: sum(monthlyCompleted, 'subtotal_inr'),
      monthly_orders: monthlyCompleted.length,
      total_sales_inr: sum(completed, 'subtotal_inr'),
      total_commission_inr: sum(completed, 'commission_inr'),
      pending_orders: shopOrders.filter((o) => ['PLACED', 'ACCEPTED', 'PREPARING'].includes(o.status)).length,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
