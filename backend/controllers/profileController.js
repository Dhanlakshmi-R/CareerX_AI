import mongoose from 'mongoose';
import Profile from '../models/Profile.js';
import User from '../models/User.js';

const cleanStringArray = (values) => {
  if (!Array.isArray(values)) return undefined;
  return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
};

const buildUpdatePayload = (body = {}) => {
  const payload = {};

  const textFields = ['fullName', 'phone', 'college', 'degree', 'department', 'graduationYear', 'location', 'profileImageUrl'];
  textFields.forEach((field) => {
    if (typeof body[field] === 'string') {
      payload[field] = body[field].trim();
    }
  });

  if (body.cgpa !== undefined && body.cgpa !== null && body.cgpa !== '') {
    payload.cgpa = Number(body.cgpa);
  }

  ['skills', 'targetCompanies', 'interests'].forEach((field) => {
    const cleaned = cleanStringArray(body[field]);
    if (cleaned !== undefined) payload[field] = cleaned;
  });

  // Email and user reference are deliberately not writable through this endpoint.
  return payload;
};

const ensureProfile = async (user) => {
  let profile = await Profile.findOne({ user: user._id });

  if (!profile) {
    profile = await Profile.create({
      user: user._id,
      fullName: user.name,
      email: user.email,
    });
  }

  return profile;
};

export const getProfile = async (req, res, next) => {
  try {
    const profile = await ensureProfile(req.user);
    return res.json(profile);
  } catch (error) {
    return next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const payload = buildUpdatePayload(req.body);

    if (Object.keys(payload).length === 0) {
      return res.status(422).json({ message: 'No valid profile fields were provided' });
    }

    // Registration always creates a profile, but self-heal if one is missing so
    // an update can never insert a profile without its required user reference.
    await ensureProfile(req.user);

    const profile = await Profile.findOneAndUpdate(
      { user: req.user._id },
      { $set: payload },
      {
        returnDocument: 'after',
        runValidators: true,
        context: 'query',
      }
    );

    if (payload.fullName) {
      await User.findByIdAndUpdate(
        req.user._id,
        { $set: { name: payload.fullName } },
        { runValidators: true }
      );
    }

    return res.json(profile);
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      error.statusCode = 422;
    }
    return next(error);
  }
};
