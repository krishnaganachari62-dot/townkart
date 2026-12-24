import express from 'express';
import { z } from 'zod';
import { store, newId } from '../db/store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

const createOrderSchema = z.object({
  shop_id: z.string().min(1),
  fulfillment_type: z.enum(['delivery', 'pickup']),
  payment_method: z.enum(['cod', 'pay_at_shop', 'upi_online', 'upi_demo']).default('cod'),
  delivery_address: z.string().max(300).optional().default(''),
  customer_lat: z.number().min(-90).max(90).optional().nullable(),
  customer_lng: z.number().min(-180).max(180).optional().nullable(),
  customer_phone: z.string().regex(/^[6-9]\d{9}$/, 'Valid 10-digit phone required'),
  notes: z.string().max(300).optional().default(''),
  items: z
    .array(
      z.object({
        product_id: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      })
    )
    .min(1, 'Cart cannot be empty'),
});

const complaintSchema = z.object({
  shop_id: z.string().optional().nullable(),
  order_id: z.string().optional().nullable(),
  subject: z.string().min(3).max(120),
  description: z.string().min(5).max(1000),
});

router.use(requireAuth, requireRole('customer', 'admin'));

router.post('/orders', validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const { shop_id, fulfillment_type, payment_method, delivery_address, customer_phone, notes, items, customer_lat, customer_lng } = req.body;

    const shop = await store.findOne('shops', (s) => s.id === shop_id && s.is_approved);
    if (!shop) {
      return res.status(404).json({ error: 'Selected shop not found or unavailable.' });
    }
    const shopCategory = await store.findOne('categories', (c) => c.id === shop.category_id);
    if (shopCategory && shopCategory.is_active === false) {
      return res.status(400).json({ error: `${shopCategory.name_en} is temporarily unavailable.` });
    }
    if (!shop.is_open) {
      return res.status(400).json({ error: 'This shop is currently closed.' });
    }
    if (fulfillment_type === 'delivery' && !shop.delivery_available) {
      return res.status(400).json({ error: 'This shop does not offer delivery. Please choose Pickup.' });
    }
    if (fulfillment_type === 'pickup' && !shop.pickup_available) {
      return res.status(400).json({ error: 'This shop does not offer self-pickup.' });
    }
    if (fulfillment_type === 'delivery' && (!delivery_address || delivery_address.trim().length < 5)) {
      return res.status(400).json({ error: 'Please provide a valid delivery address.' });
    }

    const allProducts = await store.getAll('products');
    const orderItems = [];
    let subtotal = 0;

    for (const reqItem of items) {
      const product = allProducts.find((p) => p.id === reqItem.product_id && p.shop_id === shop.id);
      if (!product || !product.is_available) {
        return res.status(400).json({ error: `Product ${reqItem.product_id} is unavailable.` });
      }
      if (product.stock_qty < reqItem.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for "${product.name}". Only ${product.stock_qty} left.`,
        });
      }
      const lineTotal = Number(product.price_inr) * reqItem.quantity;
      subtotal += lineTotal;
      orderItems.push({
        product_id: product.id,
        product_name: product.name,
        unit_price_inr: Number(product.price_inr),
        quantity: reqItem.quantity,
        line_total_inr: lineTotal,
      });
    }

    if (subtotal < 10) {
      return res.status(400).json({
        error: 'Minimum order amount is ₹10.',
      });
    }

    // Deduct stock
    for (const item of orderItems) {
      const prod = allProducts.find((p) => p.id === item.product_id);
      await store.update('products', prod.id, {
        stock_qty: Math.max(0, prod.stock_qty - item.quantity),
      });
    }

    const settings = await store.getSettings();
    const commissionRate = Number(settings.commission_rate_pct ?? 5);
    let deliveryFee = 0;
    if (fulfillment_type === 'delivery') {
      if (subtotal < 50) deliveryFee = 20;
      else if (subtotal < 100) deliveryFee = 10;
      else deliveryFee = Number(shop.delivery_fee || 0);
    }
    const total = subtotal + deliveryFee;
    const commissionInr = Number(((subtotal * commissionRate) / 100).toFixed(2));

    const existingOrders = await store.getAll('orders');
    const orderNum = `TK-${new Date().getFullYear()}-${1001 + existingOrders.length}`;
    const hasGps = typeof customer_lat === 'number' && typeof customer_lng === 'number';

    const order = {
      id: newId('ord'),
      order_number: orderNum,
      customer_id: req.user.id,
      shop_id: shop.id,
      delivery_partner_id: null,
      fulfillment_type,
      status: 'PLACED',
      payment_method,
      payment_status: payment_method === 'upi_online' || payment_method === 'upi_demo' ? 'paid' : 'pending',
      subtotal_inr: subtotal,
      delivery_fee_inr: deliveryFee,
      total_inr: total,
      commission_rate_pct: commissionRate,
      commission_inr: commissionInr,
      delivery_address: fulfillment_type === 'delivery' ? delivery_address.trim() : 'Self Pickup at Shop',
      customer_lat: hasGps ? customer_lat : null,
      customer_lng: hasGps ? customer_lng : null,
      customer_location_url: hasGps ? `https://www.google.com/maps?q=${customer_lat},${customer_lng}` : '',
      customer_phone,
      notes: notes || '',
      eta_minutes: fulfillment_type === 'delivery' ? 35 : 20,
      rejected_reason: '',
      items: orderItems,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    await store.insert('orders', order);
    res.status(201).json({ order });
  } catch (err) {
    next(err);
  }
});

router.get('/orders', async (req, res, next) => {
  try {
    const [orders, shops, users] = await Promise.all([
      store.getAll('orders'),
      store.getAll('shops'),
      store.getAll('users'),
    ]);
    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const myOrders = orders
      .filter((o) => o.customer_id === req.user.id)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((o) => {
        const shop = shopMap[o.shop_id];
        const dp = o.delivery_partner_id ? userMap[o.delivery_partner_id] : null;
        return {
          ...o,
          shop: shop ? { id: shop.id, name: shop.name, phone: shop.phone, address: shop.address, town: shop.town } : null,
          delivery_partner: dp ? { id: dp.id, full_name: dp.full_name, mobile: dp.mobile } : null,
        };
      });

    res.json({ orders: myOrders });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await store.findOne('orders', (o) => o.id === req.params.id);
    if (!order || (order.customer_id !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    const [shops, users] = await Promise.all([store.getAll('shops'), store.getAll('users')]);
    const shop = shops.find((s) => s.id === order.shop_id) || null;
    const dp = order.delivery_partner_id ? users.find((u) => u.id === order.delivery_partner_id) : null;
    res.json({
      order: {
        ...order,
        shop: shop ? { id: shop.id, name: shop.name, phone: shop.phone, address: shop.address, town: shop.town } : null,
        delivery_partner: dp ? { id: dp.id, full_name: dp.full_name, mobile: dp.mobile } : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/orders/:id/cancel', async (req, res, next) => {
  try {
    const order = await store.findOne('orders', (o) => o.id === req.params.id);
    if (!order || order.customer_id !== req.user.id) {
      return res.status(404).json({ error: 'Order not found.' });
    }
    if (order.status !== 'PLACED') {
      return res.status(400).json({ error: 'Only orders in PLACED status can be cancelled.' });
    }
    const updated = await store.update('orders', order.id, {
      status: 'CANCELLED',
      updated_at: new Date().toISOString(),
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/complaints', async (req, res, next) => {
  try {
    const complaints = await store.getAll('complaints');
    res.json({
      complaints: complaints
        .filter((c) => c.user_id === req.user.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/complaints', validateBody(complaintSchema), async (req, res, next) => {
  try {
    const complaint = {
      id: newId('cmp'),
      user_id: req.user.id,
      shop_id: req.body.shop_id || null,
      order_id: req.body.order_id || null,
      subject: req.body.subject,
      description: req.body.description,
      status: 'open',
      admin_notes: '',
      created_at: new Date().toISOString(),
    };
    await store.insert('complaints', complaint);
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

export default router;
