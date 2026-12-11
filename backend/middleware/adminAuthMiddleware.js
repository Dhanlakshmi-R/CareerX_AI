import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ADMIN_AUTH_COOKIE_NAME, AUTH_COOKIE_NAME } from '../utils/authCookie.js';

export const protectAdmin = async (req, res, next) => {
  // Admins sign in through the shared login page, so the normal auth cookie is
  // accepted first. The legacy admin cookie is still read for compatibility.
  const token =
    req.cookies?.[AUTH_COOKIE_NAME] || req.cookies?.[ADMIN_AUTH_COOKIE_NAME];

  if (!token) {
    return res.status(401).json({ message: 'Admin authentication required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });

    const user = await User.findById(decoded.id).select('+tokenVersion -password');

    if (!user) {
      return res.status(401).json({ message: 'Admin authentication required' });
    }

    // The database role is authoritative; the JWT claim alone is never trusted.
    if (user.role !== 'admin') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    // A token issued before the last logout (or before a forced invalidation)
    // no longer matches the stored version and must not be accepted.
    if ((decoded.v || 0) !== (user.tokenVersion || 0)) {
      return res.status(401).json({ message: 'Your admin session has ended. Please log in again.' });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: 'This admin account is not active. Please contact support.' });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Your admin session has expired. Please log in again.' });
    }
    return res.status(401).json({ message: 'Invalid admin session. Please log in again.' });
  }
};