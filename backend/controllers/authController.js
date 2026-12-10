import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import {
  AUTH_COOKIE_NAME,
  getAuthCookieOptions,
  getClearAuthCookieOptions,
  getTokenExpiry,
} from '../utils/authCookie.js';

const safeUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role || 'student',
  status: user.status || 'active',
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const normalizeEmail = (email = '') => String(email).trim().toLowerCase();

const generateToken = (res, user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured');
  }

  const token = jwt.sign(
    { id: user._id, v: user.tokenVersion || 0 },
    process.env.JWT_SECRET,
    { expiresIn: getTokenExpiry(), algorithm: 'HS256' }
  );

  res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());
};

const pickProfileFields = (body = {}) => {
  const fields = {};
  const textFields = ['college', 'degree', 'department', 'graduationYear', 'phone', 'location'];

  textFields.forEach((field) => {
    if (typeof body[field] === 'string' && body[field].trim()) {
      fields[field] = body[field].trim();
    }
  });

  if (body.cgpa !== undefined && body.cgpa !== null && body.cgpa !== '') {
    fields.cgpa = Number(body.cgpa);
  }

  return fields;
};

export const register = async (req, res, next) => {
  const { name, email, password } = req.body;

  try {
    const normalizedEmail = normalizeEmail(email);
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
    });

    let profile;
    try {
      profile = await Profile.create({
        user: user._id,
        fullName: user.name,
        email: user.email,
        ...pickProfileFields(req.body),
      });
    } catch (profileError) {
      // Keep the account collection consistent if profile creation fails.
      await User.findByIdAndDelete(user._id);
      throw profileError;
    }

    generateToken(res, user);

    return res.status(201).json({
      ...safeUser(user),
      profileId: profile._id,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email: normalizeEmail(email) }).select('+password +tokenVersion');

    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({ message: 'This account is not active. Please contact support.' });
    }

    generateToken(res, user);
    return res.json(safeUser(user));
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res) => {
  // Invalidate the presented token server-side as well as clearing the cookie,
  // so a copied cookie cannot be replayed after the user logs out.
  const token = req.cookies?.[AUTH_COOKIE_NAME];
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

  res.clearCookie(AUTH_COOKIE_NAME, getClearAuthCookieOptions());
  return res.json({ message: 'Logged out successfully' });
};

export const me = (req, res) => res.json(safeUser(req.user));
