import express from 'express';
import { z } from 'zod';
import { store, newId } from '../db/store.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { canDeliveryTransition } from '../utils/orderLifecycle.js';

const router = express.Router();
router.use(requireAuth, requireRole('delivery', 'admin'));

const statusSchema = z.object({
  status: z.enum(['OUT_FOR_DELIVERY', 'DELIVERED']),
});

router.get('/assignments', async (req, res, next) => {
  try {
    const [orders, shops, users] = await Promise.all([
      store.getAll('orders'),
      store.getAll('shops'),
      store.getAll('users'),
    ]);
    const shopMap = Object.fromEntries(shops.map((s) => [s.id, s]));
    const userMap = Object.fromEntries(users.map((u) => [u.id, u]));

    const deliveryOrders = orders
      .filter((o) => o.fulfillment_type === 'delivery' && !['REJECTED', 'CANCELLED'].includes(o.status))
      .filter(
        (o) =>
          o.delivery_partner_id === req.user.id ||
          (!o.delivery_partner_id && ['ACCEPTED', 'PREPARING'].includes(o.status))
      )
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((o) => {
        const shop = shopMap[o.shop_id];
        const cust = userMap[o.customer_id];
        return {
          ...o,
          is_assigned_to_me: o.delivery_partner_id === req.user.id,
          shop: shop ? { id: shop.id, name: shop.name, address: shop.address, phone: shop.phone, town: shop.town } : null,
          customer: cust ? { full_name: cust.full_name, mobile: o.customer_phone } : { full_name: 'Customer', mobile: o.customer_phone },
        };
      });

    res.json({ assignments: deliveryOrders });
  } catch (err) {
    next(err);
  }
});

router.post('/assignments/:orderId/accept', async (req, res, next) => {
  try {
    const order = await store.findOne('orders', (o) => o.id === req.params.orderId);
    if (!order || order.fulfillment_type !== 'delivery') {
      return res.status(404).json({ error: 'Delivery order not found.' });
    }
    if (order.delivery_partner_id && order.delivery_partner_id !== req.user.id) {
      return res.status(409).json({ error: 'This delivery has already been claimed by another partner.' });
    }
    const updated = await store.update('orders', order.id, {
      delivery_partner_id: req.user.id,
      updated_at: new Date().toISOString(),
    });
    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/assignments/:orderId/status', validateBody(statusSchema), async (req, res, next) => {
  try {
    const order = await store.findOne('orders', (o) => o.id === req.params.orderId);
    if (!order || (order.delivery_partner_id !== req.user.id && req.user.role !== 'admin')) {
      return res.status(404).json({ error: 'Assigned delivery order not found.' });
    }
    if (!canDeliveryTransition(order.status, req.body.status)) {
      return res.status(400).json({
        error: `Cannot transition delivery from ${order.status} to ${req.body.status}.`,
      });
    }

    const patch = {
      status: req.body.status,
      updated_at: new Date().toISOString(),
    };
    if (req.body.status === 'DELIVERED') {
      patch.payment_status = 'paid';
    }
    const updated = await store.update('orders', order.id, patch);

    // Record payout when delivered
    if (req.body.status === 'DELIVERED') {
      const existingPayout = await store.findOne('delivery_payouts', (p) => p.order_id === order.id);
      if (!existingPayout) {
        const settings = await store.getSettings();
        const payoutAmt = Math.max(Number(order.delivery_fee_inr || 0), Number(settings.delivery_base_payout_inr || 25));
        await store.insert('delivery_payouts', {
          id: newId('pay'),
          delivery_partner_id: order.delivery_partner_id,
          order_id: order.id,
          amount_inr: payoutAmt,
          status: 'pending',
          paid_at: null,
          created_at: new Date().toISOString(),
        });
      }
    }

    res.json({ order: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/earnings', async (req, res, next) => {
  try {
    const payouts = await store.getAll('delivery_payouts');
    const mine = payouts.filter((p) => p.delivery_partner_id === req.user.id);
    const totalEarned = mine.reduce((acc, p) => acc + Number(p.amount_inr || 0), 0);
    const paidOut = mine.filter((p) => p.status === 'paid').reduce((acc, p) => acc + Number(p.amount_inr || 0), 0);
    const pendingPayout = totalEarned - paidOut;

    res.json({
      total_deliveries: mine.length,
      total_earned_inr: totalEarned,
      paid_out_inr: paidOut,
      pending_payout_inr: pendingPayout,
      payouts: mine.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
