import express from 'express';
import { store } from '../db/store.js';
import { env } from '../config/env.js';

const router = express.Router();

router.get('/config', async (_req, res, next) => {
  try {
    const settings = await store.getSettings();
    res.json({
      platform_name: 'TownKart',
      owner: 'Krishna Ranganath Ganachari',
      support_phone: '8105682862',
      recovery_email: 'tablepilotofficial@gmail.com',
      data_mode: env.dataMode,
      active_towns: settings.active_towns || ['Guledgudda', 'Bagalkot', 'Vijayapura', 'Hubli-Dharwad'],
      subscription_plans: settings.subscription_plans || {},
    });
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await store.getAll('categories');
    const sorted = [...categories].sort((a, b) => (a.display_order || 0) - (b.display_order || 0));
    res.json({ categories: sorted });
  } catch (err) {
    next(err);
  }
});

router.get('/shops', async (req, res, next) => {
  try {
    const { town, category, search, featured } = req.query;
    const [shops, categories, products] = await Promise.all([
      store.getAll('shops'),
      store.getAll('categories'),
      store.getAll('products'),
    ]);

    const catMap = Object.fromEntries(categories.map((c) => [c.id, c]));

    let filtered = shops.filter((s) => s.is_approved);

    if (town && town !== 'All') {
      filtered = filtered.filter((s) => s.town.toLowerCase() === String(town).toLowerCase());
    }
    if (category) {
      const cat = categories.find((c) => c.slug === category || c.id === category);
      if (cat) {
        filtered = filtered.filter((s) => s.category_id === cat.id);
      }
    }
    if (featured === 'true') {
      filtered = filtered.filter((s) => s.is_featured);
    }
    if (search) {
      const q = String(search).toLowerCase();
      filtered = filtered.filter((s) => {
        const matchShop =
          s.name.toLowerCase().includes(q) ||
          (s.description || '').toLowerCase().includes(q) ||
          (s.area || '').toLowerCase().includes(q);
        const matchProduct = products.some(
          (p) => p.shop_id === s.id && p.name.toLowerCase().includes(q)
        );
        return matchShop || matchProduct;
      });
    }

    // Featured first, then rating
    filtered.sort((a, b) => {
      if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
      return (b.rating || 0) - (a.rating || 0);
    });

    const enriched = filtered.map((s) => ({
      ...s,
      category: catMap[s.category_id] || null,
      product_count: products.filter((p) => p.shop_id === s.id && p.is_available).length,
    }));

    res.json({ shops: enriched });
  } catch (err) {
    next(err);
  }
});

router.get('/shops/:id', async (req, res, next) => {
  try {
    const shop = await store.findOne('shops', (s) => s.id === req.params.id && s.is_approved);
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found or not yet approved.' });
    }
    const [categories, products] = await Promise.all([
      store.getAll('categories'),
      store.getAll('products'),
    ]);
    const category = categories.find((c) => c.id === shop.category_id) || null;
    const shopProducts = products.filter((p) => p.shop_id === shop.id);
    res.json({ shop: { ...shop, category }, products: shopProducts });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { search, town } = req.query;
    const [products, shops] = await Promise.all([
      store.getAll('products'),
      store.getAll('shops'),
    ]);
    const approvedShops = new Map(
      shops
        .filter((s) => s.is_approved && (!town || town === 'All' || s.town.toLowerCase() === String(town).toLowerCase()))
        .map((s) => [s.id, s])
    );

    let list = products.filter((p) => approvedShops.has(p.shop_id) && p.is_available);
    if (search) {
      const q = String(search).toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.name_kn || '').toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q)
      );
    }

    const enriched = list.map((p) => ({
      ...p,
      shop_name: approvedShops.get(p.shop_id)?.name || '',
      shop_town: approvedShops.get(p.shop_id)?.town || '',
    }));
    res.json({ products: enriched });
  } catch (err) {
    next(err);
  }
});

router.get('/ads', async (req, res, next) => {
  try {
    const { town } = req.query;
    const ads = await store.getAll('promotional_ads');
    let active = ads.filter((a) => a.is_active);
    if (town && town !== 'All') {
      active = active.filter((a) => a.town.toLowerCase() === String(town).toLowerCase());
    }
    res.json({ ads: active });
  } catch (err) {
    next(err);
  }
});


router.get('/notifications', async (_req, res, next) => {
  try {
    const notifications = (await store.getAll('notifications')) || [];
    const sorted = [...notifications].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 15);
    res.json({ notifications: sorted });
  } catch (err) {
    next(err);
  }
});

export default router;
