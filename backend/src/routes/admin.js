import express from 'express';
import { z } from 'zod';
import { store, newId } from '../db/store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();
router.use(requireAuth, requireRole('admin', 'manager'));

const adminOnly = requireRole('admin');

const ALLOWED_ORDER_STATUSES = [
  'PLACED',
  'ACCEPTED',
  'PREPARING',
  'READY_FOR_PICKUP',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'PICKED_UP',
  'REJECTED',
  'CANCELLED',
];

router.get('/dashboard', adminOnly, async (_req, res, next) => {
  try {
    const [users, shops, products, orders, subscriptions, ads, payouts, expenses] = await Promise.all([
      store.getAll('users'),
      store.getAll('shops'),
      store.getAll('products'),
      store.getAll('orders'),
      store.getAll('merchant_subscriptions'),
      store.getAll('promotional_ads'),
      store.getAll('delivery_payouts'),
      store.getAll('platform_expenses'),
    ]);

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now.getTime() - 7 * 86400 * 1000);
    const monthStr = now.toISOString().slice(0, 7);

    const completed = orders.filter((o) => o.status === 'DELIVERED' || o.status === 'PICKED_UP');
    const sum = (arr, fn) => arr.reduce((acc, x) => acc + Number(fn(x) || 0), 0);

    const dailySales = sum(completed.filter((o) => o.created_at.slice(0, 10) === todayStr), (o) => o.total_inr);
    const weeklySales = sum(completed.filter((o) => new Date(o.created_at) >= weekAgo), (o) => o.total_inr);
    const monthlySales = sum(completed.filter((o) => o.created_at.slice(0, 7) === monthStr), (o) => o.total_inr);

    const commissionRevenue = sum(completed, (o) => o.commission_inr);
    const subscriptionRevenue = sum(subscriptions.filter((s) => s.status === 'active'), (s) => s.amount_inr);
    const adRevenue = sum(ads.filter((a) => a.is_active), (a) => a.monthly_fee_inr);
    const totalPlatformRevenue = commissionRevenue + subscriptionRevenue + adRevenue;

    const totalDeliveryPayouts = sum(payouts, (p) => p.amount_inr);
    const totalExpenses = sum(expenses, (e) => e.amount_inr) + totalDeliveryPayouts;

    res.json({
      counts: {
        customers: users.filter((u) => u.role === 'customer').length,
        delivery_partners: users.filter((u) => u.role === 'delivery').length,
        shops: shops.length,
        products: products.length,
        pending_shop_approvals: shops.filter((s) => !s.is_approved).length,
        active_orders: orders.filter((o) => !['DELIVERED', 'PICKED_UP', 'REJECTED', 'CANCELLED'].includes(o.status)).length,
        total_orders: orders.length,
        completed_orders: completed.length,
      },
      sales: {
        daily_inr: dailySales,
        weekly_inr: weeklySales,
        monthly_inr: monthlySales,
        gross_gmv_inr: sum(completed, (o) => o.total_inr),
      },
      financials: {
        commission_revenue_inr: commissionRevenue,
        subscription_revenue_inr: subscriptionRevenue,
        ad_revenue_inr: adRevenue,
        total_revenue_inr: totalPlatformRevenue,
        delivery_payouts_inr: totalDeliveryPayouts,
        operating_expenses_inr: sum(expenses, (e) => e.amount_inr),
        total_expenses_inr: totalExpenses,
        net_profit_inr: totalPlatformRevenue - totalExpenses,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ORDERS & LOCATION STATUS
router.get('/orders', async (_req, res, next) => {
  try {
    const [orders, shops, users] = await Promise.all([
      store.getAll('orders'),
      store.getAll('shops'),
      store.getAll('users'),
    ]);
    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const enriched = orders
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((o) => ({
        ...o,
        shop_name: shopMap[o.shop_id]?.name || 'Shop',
        customer_name: userMap[o.customer_id]?.full_name || 'Customer',
        customer_mobile: o.customer_phone || userMap[o.customer_id]?.mobile || '',
      }));
    res.json({ orders: enriched });
  } catch (err) {
    next(err);
  }
});

const updateOrderStatusSchema = z.object({
  status: z.enum(ALLOWED_ORDER_STATUSES),
  location_note: z.string().max(250).optional(),
  eta_minutes: z.coerce.number().min(0).max(300).optional(),
  rejected_reason: z.string().max(250).optional(),
});

router.patch('/orders/:id/status', validateBody(updateOrderStatusSchema), async (req, res, next) => {
  try {
    const existing = await store.findOne('orders', (o) => o.id === req.params.id);
    if (!existing) return res.status(404).json({ error: 'Order not found.' });

    const patch = {
      status: req.body.status,
      updated_at: new Date().toISOString(),
    };
    if (typeof req.body.location_note === 'string') patch.location_note = req.body.location_note.trim();
    if (typeof req.body.eta_minutes === 'number') patch.eta_minutes = req.body.eta_minutes;
    if (typeof req.body.rejected_reason === 'string') patch.rejected_reason = req.body.rejected_reason.trim();

    if (req.body.status === 'DELIVERED' || req.body.status === 'PICKED_UP') {
      patch.payment_status = 'paid';
    }

    const history = Array.isArray(existing.location_updates) ? [...existing.location_updates] : [];
    if (patch.location_note) {
      history.unshift({
        status: patch.status,
        location_note: patch.location_note,
        updated_at: patch.updated_at,
      });
      patch.location_updates = history.slice(0, 20);
    }

    const updated = await store.update('orders', req.params.id, patch);
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

// SHOPS / HOTELS MANAGEMENT
router.get('/shops', adminOnly, async (_req, res, next) => {
  try {
    const [shops, users, categories] = await Promise.all([
      store.getAll('shops'),
      store.getAll('users'),
      store.getAll('categories'),
    ]);
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
    const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

    res.json({
      shops: shops.map((s) => ({
        ...s,
        owner_name: userMap[s.owner_id]?.full_name || 'Super Admin',
        category_name: catMap[s.category_id]?.name_en || '',
      })),
    });
  } catch (err) {
    next(err);
  }
});

const createShopAdminSchema = z.object({
  name: z.string().min(2).max(120),
  category_id: z.string().min(1),
  town: z.string().min(2).default('Guledgudda'),
  address: z.string().min(2).max(250).default('Main Road, Guledgudda'),
  phone: z.string().min(8).max(15).default('9900000001'),
  description: z.string().max(400).optional().default(''),
  opening_hours: z.string().max(100).optional().default('7:00 AM - 10:00 PM'),
  image_url: z.string().max(1000).optional().default(''),
  delivery_available: z.boolean().optional().default(true),
  pickup_available: z.boolean().optional().default(true),
  delivery_fee: z.coerce.number().min(0).optional().default(20),
  min_order_amount: z.coerce.number().min(0).optional().default(40),
  is_featured: z.boolean().optional().default(false),
});

router.post('/shops', adminOnly, validateBody(createShopAdminSchema), async (req, res, next) => {
  try {
    const shop = {
      id: newId('shop'),
      owner_id: req.user.id,
      ...req.body,
      is_open: true,
      is_approved: true,
      subscription_plan: 'free',
      subscription_status: 'active',
      rating: 4.8,
      created_at: new Date().toISOString(),
    };
    await store.insert('shops', shop);
    res.status(201).json({ shop });
  } catch (err) {
    next(err);
  }
});

const updateShopAdminSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  image_url: z.string().max(1000).optional(),
  description: z.string().max(400).optional(),
  address: z.string().max(250).optional(),
  phone: z.string().max(15).optional(),
  opening_hours: z.string().max(100).optional(),
  delivery_fee: z.coerce.number().min(0).optional(),
  is_approved: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  is_open: z.boolean().optional(),
  subscription_plan: z.enum(['free', 'basic', 'pro', 'premium']).optional(),
  subscription_status: z.enum(['trial', 'active', 'expired', 'suspended']).optional(),
});

router.patch('/shops/:id', adminOnly, validateBody(updateShopAdminSchema), async (req, res, next) => {
  try {
    const updated = await store.update('shops', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Shop not found.' });
    res.json({ shop: updated });
  } catch (err) {
    next(err);
  }
});

// ITEMS / PRODUCTS MANAGEMENT (Idli, Puri, Prices, Images, Availability)
router.get('/products', adminOnly, async (req, res, next) => {
  try {
    const [products, shops] = await Promise.all([store.getAll('products'), store.getAll('shops')]);
    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));
    const { shop_id } = req.query;
    const list = shop_id ? products.filter((p) => p.shop_id === shop_id) : products;
    res.json({
      products: list.map((p) => ({
        ...p,
        shop_name: shopMap[p.shop_id]?.name || 'Shop',
      })),
    });
  } catch (err) {
    next(err);
  }
});

const createProductSchema = z.object({
  shop_id: z.string().min(1),
  name: z.string().min(1).max(120),
  name_kn: z.string().max(120).optional().default(''),
  description: z.string().max(300).optional().default(''),
  unit: z.string().max(40).optional().default('1 plate'),
  price_inr: z.coerce.number().min(0),
  stock_qty: z.coerce.number().min(0).optional().default(50),
  image_url: z.string().max(1000).optional().default(''),
  is_available: z.boolean().optional().default(true),
});

router.post('/products', adminOnly, validateBody(createProductSchema), async (req, res, next) => {
  try {
    const shop = await store.findOne('shops', (s) => s.id === req.body.shop_id);
    if (!shop) return res.status(404).json({ error: 'Selected hotel/shop not found.' });

    const product = {
      id: newId('prd'),
      ...req.body,
      created_at: new Date().toISOString(),
    };
    await store.insert('products', product);
    res.status(201).json({ product });
  } catch (err) {
    next(err);
  }
});

const updateProductSchema = z.object({
  shop_id: z.string().min(1).optional(),
  name: z.string().min(1).max(120).optional(),
  name_kn: z.string().max(120).optional(),
  description: z.string().max(300).optional(),
  unit: z.string().max(40).optional(),
  price_inr: z.coerce.number().min(0).optional(),
  stock_qty: z.coerce.number().min(0).optional(),
  image_url: z.string().max(1000).optional(),
  is_available: z.boolean().optional(),
});

router.patch('/products/:id', adminOnly, validateBody(updateProductSchema), async (req, res, next) => {
  try {
    const updated = await store.update('products', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Item not found.' });
    res.json({ product: updated });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', adminOnly, async (req, res, next) => {
  try {
    const removed = await store.remove('products', req.params.id);
    if (!removed) return res.status(404).json({ error: 'Item not found.' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    next(err);
  }
});

// USERS
router.get('/users', adminOnly, async (_req, res, next) => {
  try {
    const users = await store.getAll('users');
    res.json({
      users: users.map(({ password_hash: _pw, ...u }) => u),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/users/:id', adminOnly, async (req, res, next) => {
  try {
    const { is_active, role } = req.body;
    const patch = {};
    if (typeof is_active === 'boolean') patch.is_active = is_active;
    if (role && ['customer', 'delivery', 'manager', 'admin'].includes(role)) patch.role = role;
    const updated = await store.update('users', req.params.id, patch);
    if (!updated) return res.status(404).json({ error: 'User not found.' });
    const { password_hash: _pw, ...safe } = updated;
    res.json({ user: safe });
  } catch (err) {
    next(err);
  }
});

// CATEGORIES
router.get('/categories', adminOnly, async (_req, res, next) => {
  try {
    const categories = await store.getAll('categories');
    res.json({ categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', adminOnly, async (req, res, next) => {
  try {
    const { name_en, name_kn, icon = 'store', image_url = '' } = req.body;
    if (!name_en || !name_kn) {
      return res.status(400).json({ error: 'Both English and Kannada category names are required.' });
    }
    const slug = name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const categories = await store.getAll('categories');
    const cat = {
      id: newId('cat'),
      name_en,
      name_kn,
      slug,
      icon,
      image_url,
      display_order: categories.length + 1,
      is_active: true,
    };
    await store.insert('categories', cat);
    res.status(201).json({ category: cat });
  } catch (err) {
    next(err);
  }
});

router.patch('/categories/:id', adminOnly, async (req, res, next) => {
  try {
    const prev = await store.findOne('categories', (c) => c.id === req.params.id);
    if (!prev) return res.status(404).json({ error: 'Category not found.' });
    const updated = await store.update('categories', req.params.id, req.body);
    if (prev.is_active === false && updated.is_active === true) {
      await store.insert('notifications', {
        id: newId('ntf'),
        title: `${updated.name_en} is now available!`,
        message: `You can now order from ${updated.name_en} on TownKart.`,
        category_id: updated.id,
        category_name: updated.name_en,
        created_at: new Date().toISOString(),
      });
    }
    res.json({ category: updated });
  } catch (err) {
    next(err);
  }
});

// PAYOUTS, EXPENSES, ADS, COMPLAINTS, SETTINGS
router.get('/payouts', adminOnly, async (_req, res, next) => {
  try {
    const [payouts, users] = await Promise.all([store.getAll('delivery_payouts'), store.getAll('users')]);
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
    res.json({
      payouts: payouts.map((p) => ({
        ...p,
        partner_name: userMap[p.delivery_partner_id]?.full_name || 'Partner',
        partner_mobile: userMap[p.delivery_partner_id]?.mobile || '',
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/payouts/:id/pay', adminOnly, async (req, res, next) => {
  try {
    const updated = await store.update('delivery_payouts', req.params.id, {
      status: 'paid',
      paid_at: new Date().toISOString(),
    });
    if (!updated) return res.status(404).json({ error: 'Payout not found.' });
    res.json({ payout: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/expenses', adminOnly, async (_req, res, next) => {
  try {
    const expenses = await store.getAll('platform_expenses');
    res.json({ expenses: expenses.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) });
  } catch (err) {
    next(err);
  }
});

router.post('/expenses', adminOnly, async (req, res, next) => {
  try {
    const { title, category = 'operations', amount_inr, incurred_date, notes = '' } = req.body;
    if (!title || Number(amount_inr) < 0) {
      return res.status(400).json({ error: 'Valid expense title and amount are required.' });
    }
    const exp = {
      id: newId('exp'),
      title,
      category,
      amount_inr: Number(amount_inr),
      incurred_date: incurred_date || new Date().toISOString().slice(0, 10),
      notes,
      created_at: new Date().toISOString(),
    };
    await store.insert('platform_expenses', exp);
    res.status(201).json({ expense: exp });
  } catch (err) {
    next(err);
  }
});

router.get('/ads', adminOnly, async (_req, res, next) => {
  try {
    const ads = await store.getAll('promotional_ads');
    res.json({ ads });
  } catch (err) {
    next(err);
  }
});

router.post('/ads', adminOnly, async (req, res, next) => {
  try {
    const { title, subtitle = '', shop_id = null, town = 'Guledgudda', badge_text = 'Sponsored', monthly_fee_inr = 499 } = req.body;
    if (!title) return res.status(400).json({ error: 'Ad title is required.' });
    const ad = {
      id: newId('ad'),
      title,
      subtitle,
      shop_id,
      town,
      badge_text,
      is_active: true,
      monthly_fee_inr: Number(monthly_fee_inr),
      created_at: new Date().toISOString(),
    };
    await store.insert('promotional_ads', ad);
    res.status(201).json({ ad });
  } catch (err) {
    next(err);
  }
});

router.patch('/ads/:id', adminOnly, async (req, res, next) => {
  try {
    const updated = await store.update('promotional_ads', req.params.id, req.body);
    if (!updated) return res.status(404).json({ error: 'Ad not found.' });
    res.json({ ad: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/complaints', adminOnly, async (_req, res, next) => {
  try {
    const [complaints, users] = await Promise.all([store.getAll('complaints'), store.getAll('users')]);
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));
    res.json({
      complaints: complaints.map((c) => ({
        ...c,
        user_name: userMap[c.user_id]?.full_name || 'User',
        user_mobile: userMap[c.user_id]?.mobile || '',
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/complaints/:id', adminOnly, async (req, res, next) => {
  try {
    const { status, admin_notes } = req.body;
    const updated = await store.update('complaints', req.params.id, { status, admin_notes });
    if (!updated) return res.status(404).json({ error: 'Complaint not found.' });
    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', adminOnly, async (_req, res, next) => {
  try {
    const settings = await store.getSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.patch('/settings', adminOnly, async (req, res, next) => {
  try {
    const updated = await store.updateSettings(req.body);
    res.json({ settings: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
