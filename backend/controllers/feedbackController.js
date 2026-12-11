import Feedback from '../models/Feedback.js';

const FEEDBACK_CATEGORIES = ['general', 'resume', 'interview', 'companies', 'support'];
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

const validationError = (res, message, status = 400) =>
  res.status(status).json({ success: false, message });

const normalizeMessage = (value) =>
  value === null || value === undefined ? '' : String(value).replace(/\s+/g, ' ').trim();

export const toStudentFeedback = (doc) => {
  if (!doc) return null;
  const source = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(source._id),
    rating: source.rating,
    message: source.message || '',
    category: source.category || 'general',
    status: source.status || 'new',
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
  };
};

/**
 * Submit feedback for the signed-in student. Existing student authentication
 * supplies the owner, so a student can never submit feedback as someone else.
 */
export const createFeedback = async (req, res, next) => {
  try {
    if (req.user.role !== 'student') {
      return validationError(res, 'Only students can submit feedback.', 403);
    }

    const rating = Number(req.body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return validationError(res, 'Rating must be a whole number between 1 and 5.');
    }

    const message = normalizeMessage(req.body?.message);
    if (message.length < 5) {
      return validationError(res, 'Please write at least a few words so we can act on your feedback.');
    }
    if (message.length > 1000) {
      return validationError(res, 'Feedback cannot exceed 1000 characters.');
    }

    const category = FEEDBACK_CATEGORIES.includes(req.body?.category)
      ? req.body.category
      : 'general';

    // Guard against double-clicks and accidental resubmits without blocking a
    // student from sharing genuinely new feedback later.
    const recentDuplicate = await Feedback.findOne({
      student: req.user._id,
      rating,
      message,
      createdAt: { $gte: new Date(Date.now() - DUPLICATE_WINDOW_MS) },
    })
      .select('_id')
      .lean();

    if (recentDuplicate) {
      return validationError(
        res,
        'It looks like you just submitted this feedback. Please wait a moment before sending it again.',
        409
      );
    }

    const feedback = await Feedback.create({
      student: req.user._id,
      rating,
      message,
      category,
      status: 'new',
    });

    return res.status(201).json({
      success: true,
      feedback: toStudentFeedback(feedback),
      message: 'Thanks for sharing your feedback.',
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * The signed-in student's own feedback history. Only the authenticated owner's
 * records are ever queried; ids from the client are ignored.
 */
export const getMyFeedback = async (req, res, next) => {
  try {
    if (req.user.role !== 'student') {
      return validationError(res, 'Only students have personal feedback records.', 403);
    }

    const feedback = await Feedback.find({ student: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.json({
      success: true,
      feedback: feedback.map(toStudentFeedback),
      count: feedback.length,
    });
  } catch (error) {
    return next(error);
  }
};
