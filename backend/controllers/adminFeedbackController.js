import mongoose from 'mongoose';
import Feedback from '../models/Feedback.js';
import User from '../models/User.js';

const validationError = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const STOP_WORDS = new Set([
  'about', 'after', 'again', 'against', 'almost', 'also', 'always', 'because', 'been',
  'before', 'being', 'better', 'between', 'both', 'could', 'does', 'doing', 'done',
  'during', 'each', 'every', 'from', 'further', 'good', 'great', 'have', 'having',
  'here', 'into', 'just', 'like', 'make', 'many', 'more', 'most', 'much', 'must',
  'need', 'only', 'other', 'over', 'please', 'really', 'same', 'should', 'some',
  'such', 'than', 'that', 'their', 'them', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'under', 'until', 'very', 'want', 'well', 'were', 'what',
  'when', 'where', 'which', 'while', 'will', 'with', 'would', 'your', 'yours',
  'careerx', 'app', 'application', 'also', 'able', 'using', 'used', 'feel', 'think',
  'experience', 'student', 'students', 'feedback', 'suggestion', 'suggestions',
]);

export const toAdminFeedback = (doc) => {
  if (!doc) return null;
  const source = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  const student = source.student;
  return {
    id: String(source._id),
    rating: source.rating,
    message: source.message || '',
    category: source.category || 'general',
    status: source.status || 'new',
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
    student:
      student && typeof student === 'object' && (student.name || student.email)
        ? {
            id: String(student._id),
            name: student.name || '',
            email: student.email || '',
          }
        : null,
  };
};

const parseDay = (value, endOfDay = false) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'invalid';
  if (endOfDay) date.setHours(23, 59, 59, 999);
  else date.setHours(0, 0, 0, 0);
  return date;
};

export const getAdminFeedback = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const search = String(req.query.search || '').trim();
    const ratingFilter = String(req.query.rating || 'all');
    const statusFilter = String(req.query.status || 'all');

    const filter = {};

    if (ratingFilter !== 'all') {
      const rating = Number(ratingFilter);
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return validationError(res, 'Rating filter must be between 1 and 5.');
      }
      filter.rating = rating;
    }

    if (['new', 'reviewed', 'resolved'].includes(statusFilter)) {
      filter.status = statusFilter;
    }

    const from = parseDay(req.query.from);
    const to = parseDay(req.query.to, true);
    if (from === 'invalid' || to === 'invalid') {
      return validationError(res, 'Date filters must be valid dates.');
    }
    if (from || to) {
      filter.createdAt = {};
      if (from) filter.createdAt.$gte = from;
      if (to) filter.createdAt.$lte = to;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const studentMatches = await User.find({
        role: 'student',
        $or: [{ name: regex }, { email: regex }],
      })
        .select('_id')
        .limit(200)
        .lean();

      filter.$or = [
        { message: regex },
        { student: { $in: studentMatches.map((student) => student._id) } },
      ];
    }

    const [feedback, total] = await Promise.all([
      Feedback.find(filter)
        .populate('student', 'name email')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Feedback.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      feedback: feedback.map(toAdminFeedback),
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    });
  } catch (error) {
    return next(error);
  }
};

export const getFeedbackStats = async (req, res, next) => {
  try {
    const [aggregate, statusRows, categoryRows, messages] = await Promise.all([
      Feedback.aggregate([
        { $match: { rating: { $gte: 1, $lte: 5 } } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            average: { $avg: '$rating' },
            rating1: { $sum: { $cond: [{ $eq: ['$rating', 1] }, 1, 0] } },
            rating2: { $sum: { $cond: [{ $eq: ['$rating', 2] }, 1, 0] } },
            rating3: { $sum: { $cond: [{ $eq: ['$rating', 3] }, 1, 0] } },
            rating4: { $sum: { $cond: [{ $eq: ['$rating', 4] }, 1, 0] } },
            rating5: { $sum: { $cond: [{ $eq: ['$rating', 5] }, 1, 0] } },
          },
        },
      ]),
      Feedback.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Feedback.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
      Feedback.find({ message: { $ne: '' } })
        .select('message')
        .sort({ createdAt: -1 })
        .limit(500)
        .lean(),
    ]);

    const summary = aggregate[0] || {};
    const total = summary.total || 0;
    const average = typeof summary.average === 'number'
      ? Math.round(summary.average * 10) / 10
      : null;

    const distribution = [1, 2, 3, 4, 5].map((rating) => ({
      rating,
      count: summary[`rating${rating}`] || 0,
    }));

    const statusCounts = { new: 0, reviewed: 0, resolved: 0 };
    statusRows.forEach((row) => {
      if (row._id in statusCounts) statusCounts[row._id] = row.count;
    });

    const categories = categoryRows.reduce((accumulator, row) => {
      const key = row._id || 'general';
      accumulator[key] = row.count;
      return accumulator;
    }, {});

    const keywordCounts = new Map();
    for (const entry of messages) {
      const words = String(entry.message || '')
        .toLowerCase()
        .match(/[a-z][a-z0-9+#.-]{3,}/g) || [];
      const seen = new Set();
      for (const word of words) {
        const cleaned = word.replace(/[.-]+$/, '');
        if (cleaned.length < 4 || STOP_WORDS.has(cleaned) || seen.has(cleaned)) continue;
        seen.add(cleaned);
        keywordCounts.set(cleaned, (keywordCounts.get(cleaned) || 0) + 1);
      }
    }

    const topKeywords = [...keywordCounts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([keyword, count]) => ({ keyword, count }));

    return res.json({
      success: true,
      total,
      averageRating: average,
      distribution,
      statusCounts,
      categories,
      topKeywords,
    });
  } catch (error) {
    return next(error);
  }
};

export const reviewFeedback = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.feedbackId)) {
      return validationError(res, 'Invalid feedback identifier.');
    }

    const status = req.body?.status || 'reviewed';
    if (!['new', 'reviewed', 'resolved'].includes(status)) {
      return validationError(res, 'Status must be new, reviewed or resolved.');
    }

    const feedback = await Feedback.findByIdAndUpdate(
      req.params.feedbackId,
      { $set: { status } },
      { new: true, runValidators: true }
    )
      .populate('student', 'name email')
      .lean();

    if (!feedback) return validationError(res, 'Feedback not found.', 404);

    return res.json({
      success: true,
      feedback: toAdminFeedback(feedback),
      message: status === 'reviewed' ? 'Feedback marked as reviewed.' : 'Feedback updated.',
    });
  } catch (error) {
    return next(error);
  }
};
