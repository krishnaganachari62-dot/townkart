import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { store, newId } from '../db/store.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const router = express.Router();

function sanitizeUser(user) {
  const { password_hash: _pw, ...safe } = user;
  return safe;
}

const registerSchema = z.object({
  full_name: z.string().min(2).max(100),
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
  email: z.string().email().optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['customer', 'merchant', 'delivery']).default('customer'),
  town: z.string().min(2).default('Guledgudda'),
  address: z.string().max(250).optional().default(''),
  preferred_language: z.enum(['en', 'kn']).optional().default('en'),
});

const loginSchema = z.object({
  mobile: z.string().min(10).max(15),
  password: z.string().min(1),
});

const demoOtpSchema = z.object({
  mobile: z.string().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit mobile number'),
  otp: z.string().length(6),
});

const updateProfileSchema = z.object({
  full_name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional().or(z.literal('')),
  town: z.string().min(2).optional(),
  address: z.string().max(250).optional(),
  preferred_language: z.enum(['en', 'kn']).optional(),
});

router.post('/register', validateBody(registerSchema), async (req, res, next) => {
  try {
    const existing = await store.findOne('users', (u) => u.mobile === req.body.mobile);
    if (existing) {
      return res.status(409).json({ error: 'An account with this mobile number already exists.' });
    }
    const password_hash = await bcrypt.hash(req.body.password, 10);
    const user = {
      id: newId('usr'),
      full_name: req.body.full_name.trim(),
      mobile: req.body.mobile.trim(),
      email: req.body.email || '',
      password_hash,
      role: req.body.role,
      town: req.body.town,
      address: req.body.address || '',
      preferred_language: req.body.preferred_language || 'en',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    await store.insert('users', user);
    const token = signToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validateBody(loginSchema), async (req, res, next) => {
  try {
    const user = await store.findOne('users', (u) => u.mobile === req.body.mobile.trim());
    if (!user) {
      return res.status(401).json({ error: 'Invalid mobile number or password.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is suspended. Contact Super Admin.' });
    }
    const valid = await bcrypt.compare(req.body.password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid mobile number or password.' });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    next(err);
  }
});

// Demo OTP endpoints: clearly labeled as simulated (no real SMS gateway connected)
router.post('/demo-otp/request', (req, res) => {
  const { mobile } = req.body || {};
  if (!mobile || !/^[6-9]\d{9}$/.test(mobile)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
  }
  res.json({
    demo_mode: true,
    message: 'Demo OTP generated (SMS gateway not connected). Use OTP 123456 to verify.',
    demo_otp: '123456',
  });
});

router.post('/demo-otp/verify', validateBody(demoOtpSchema), async (req, res, next) => {
  try {
    if (req.body.otp !== '123456') {
      return res.status(401).json({ error: 'Invalid Demo OTP. Use 123456.' });
    }
    let user = await store.findOne('users', (u) => u.mobile === req.body.mobile);
    if (!user) {
      const password_hash = await bcrypt.hash('demo1234', 10);
      user = {
        id: newId('usr'),
        full_name: `Customer ${req.body.mobile.slice(-4)}`,
        mobile: req.body.mobile,
        email: '',
        password_hash,
        role: 'customer',
        town: 'Guledgudda',
        address: '',
        preferred_language: 'en',
        is_active: true,
        created_at: new Date().toISOString(),
      };
      await store.insert('users', user);
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is suspended.' });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user), demo_mode: true });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

router.patch('/profile', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const updated = await store.update('users', req.user.id, req.body);
    res.json({ user: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});

export default router;
