import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { store } from '../db/store.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      mobile: user.mobile,
      name: user.full_name,
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await store.findOne('users', (u) => u.id === decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }
    if (!user.is_active) {
      return res.status(403).json({ error: 'Your account is suspended. Contact Super Admin.' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    next();
  };
}
