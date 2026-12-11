import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import {
  ADMIN_AUTH_COOKIE_NAME,
  getAdminAuthCookieOptions,
  getClearAdminAuthCookieOptions,
  getTokenExpiry,
} from '../utils/authCookie.js';

const safeAdminUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const generateAdminToken = (res, user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  const token = jwt.sign(
    { id: user._id, v: user.tokenVersion || 0, role: 'admin' },
    process.env.JWT_SECRET,
    { expiresIn: getTokenExpiry(), algorithm: 'HS256' }
  );

  res.cookie(ADMIN_AUTH_COOKIE_NAME, token, getAdminAuthCookieOptions());
};

export const adminLogin = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email: normalizeEmail(email) }).select('+password +tokenVersion');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: 'This admin account is not active. Please contact support.' });
    }

    generateAdminToken(res, user);
    return res.json(safeAdminUser(user));
  } catch (error) {
    return next(error);
  }
};

export const adminMe = (req, res) => res.json(safeAdminUser(req.user));

export const adminLogout = async (req, res) => {
  const token = req.cookies?.[ADMIN_AUTH_COOKIE_NAME];
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
      if (decoded?.id) {
        await User.updateOne({ _id: decoded.id }, { $inc: { tokenVersion: 1 } });
      }
    } catch {
      // Expired or malformed session: clearing the cookie is enough.
    }
  }

  res.clearCookie(ADMIN_AUTH_COOKIE_NAME, getClearAdminAuthCookieOptions());
  return res.json({ message: 'Logged out successfully' });
};