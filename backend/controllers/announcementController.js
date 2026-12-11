import mongoose from 'mongoose';
import Announcement from '../models/Announcement.js';
import {
  ANNOUNCEMENT_CATEGORIES,
  normalizeAnnouncementPayload,
  studentAnnouncementFilter,
  toAdminAnnouncement,
  toStudentAnnouncement,
  validateAnnouncementPayload,
} from '../services/announcementService.js';

const validationError = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* -------------------------------------------------------------------------- */
/* Student-facing reads                                                       */
/* -------------------------------------------------------------------------- */

export const getStudentAnnouncements = async (req, res, next) => {
  try {
    const announcements = await Announcement.find(studentAnnouncementFilter())
      .sort({ publishAt: -1, createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({
      success: true,
      announcements: announcements.map(toStudentAnnouncement),
      count: announcements.length,
    });
  } catch (error) {
    return next(error);
  }
};

export const getStudentAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.announcementId)) {
      return validationError(res, 'Invalid announcement identifier.');
    }

    const announcement = await Announcement.findOne({
      _id: req.params.announcementId,
      ...studentAnnouncementFilter(),
    }).lean();

    if (!announcement) {
      return validationError(res, 'Announcement not found.', 404);
    }

    return res.json({
      success: true,
      announcement: toStudentAnnouncement(announcement),
    });
  } catch (error) {
    return next(error);
  }
};

/* -------------------------------------------------------------------------- */
/* Admin management                                                           */
/* -------------------------------------------------------------------------- */

export const getAllAnnouncements = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 50));
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all').toLowerCase();
    const category = String(req.query.category || 'all');

    const filter = {};
    if (status === 'published' || status === 'draft') filter.status = status;
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (ANNOUNCEMENT_CATEGORIES.includes(category)) filter.category = category;

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ title: regex }, { description: regex }];
    }

    const [announcements, total, published, draft, active] = await Promise.all([
      Announcement.find(filter)
        .sort({ publishAt: -1, createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Announcement.countDocuments(filter),
      Announcement.countDocuments({ status: 'published' }),
      Announcement.countDocuments({ status: 'draft' }),
      Announcement.countDocuments({ isActive: true }),
    ]);

    return res.json({
      success: true,
      announcements: announcements.map(toAdminAnnouncement),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      counts: { total: published + draft, published, draft, active },
    });
  } catch (error) {
    return next(error);
  }
};

export const getAnnouncementById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.announcementId)) {
      return validationError(res, 'Invalid announcement identifier.');
    }
    const announcement = await Announcement.findById(req.params.announcementId).lean();
    if (!announcement) return validationError(res, 'Announcement not found.', 404);
    return res.json({ success: true, announcement: toAdminAnnouncement(announcement) });
  } catch (error) {
    return next(error);
  }
};

export const createAnnouncement = async (req, res, next) => {
  try {
    const payload = normalizeAnnouncementPayload(req.body || {});
    const validation = validateAnnouncementPayload(payload);
    if (validation) return validationError(res, validation);

    const announcement = await Announcement.create({
      ...payload,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      announcement: toAdminAnnouncement(announcement),
      message: 'Announcement created successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.announcementId)) {
      return validationError(res, 'Invalid announcement identifier.');
    }

    const announcement = await Announcement.findById(req.params.announcementId);
    if (!announcement) return validationError(res, 'Announcement not found.', 404);

    const payload = normalizeAnnouncementPayload(req.body || {});
    const validation = validateAnnouncementPayload(payload);
    if (validation) return validationError(res, validation);

    Object.assign(announcement, payload);
    await announcement.save();

    return res.json({
      success: true,
      announcement: toAdminAnnouncement(announcement),
      message: 'Announcement updated successfully.',
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAnnouncementStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.announcementId)) {
      return validationError(res, 'Invalid announcement identifier.');
    }

    const updates = {};
    if (req.body?.status !== undefined) {
      if (!['draft', 'published'].includes(req.body.status)) {
        return validationError(res, 'Status must be draft or published.');
      }
      updates.status = req.body.status;
    }
    if (req.body?.isActive !== undefined) {
      updates.isActive = Boolean(req.body.isActive);
    }
    if (!Object.keys(updates).length) {
      return validationError(res, 'Provide a status or isActive value to update.');
    }

    const announcement = await Announcement.findByIdAndUpdate(
      req.params.announcementId,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!announcement) return validationError(res, 'Announcement not found.', 404);

    return res.json({
      success: true,
      announcement: toAdminAnnouncement(announcement),
      message: 'Announcement status updated.',
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAnnouncement = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.announcementId)) {
      return validationError(res, 'Invalid announcement identifier.');
    }

    const deleted = await Announcement.findByIdAndDelete(req.params.announcementId);
    if (!deleted) return validationError(res, 'Announcement not found.', 404);

    return res.json({ success: true, message: 'Announcement deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};
