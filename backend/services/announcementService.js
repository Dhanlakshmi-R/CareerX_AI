/**
 * Announcement normalization, validation and API mapping.
 *
 * The same helpers are shared by the admin CRUD API and the student read API so
 * that validation rules and visibility filters cannot drift apart.
 */

export const ANNOUNCEMENT_CATEGORIES = ['Placement', 'Company Update', 'General Notice'];
export const ANNOUNCEMENT_STATUSES = ['draft', 'published'];

const text = (value, fallback = '') =>
  value === null || value === undefined ? fallback : String(value).trim();

const categoryLookup = new Map(
  ANNOUNCEMENT_CATEGORIES.map((category) => [category.toLowerCase(), category])
);

export const normalizeCategory = (value) => {
  const key = text(value).toLowerCase();
  return categoryLookup.get(key) || text(value);
};

const normalizeStatus = (value) => {
  const key = text(value, 'draft').toLowerCase();
  return ANNOUNCEMENT_STATUSES.includes(key) ? key : key;
};

const parseDate = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? 'invalid' : date;
};

export const normalizeAnnouncementPayload = (body = {}) => {
  const status = normalizeStatus(body.status);
  const isActive =
    body.isActive === undefined || body.isActive === null
      ? true
      : body.isActive === true || body.isActive === 'true';

  return {
    title: text(body.title),
    description: text(body.description),
    category: normalizeCategory(body.category),
    publishAt: parseDate(body.publishAt) || new Date(),
    expiresAt: parseDate(body.expiresAt),
    status,
    isActive,
  };
};

export const validateAnnouncementPayload = (payload) => {
  if (payload.title.length < 3) return 'Title must be at least 3 characters.';
  if (payload.title.length > 140) return 'Title cannot exceed 140 characters.';
  if (payload.description.length < 10) {
    return 'Description must be at least 10 characters.';
  }
  if (payload.description.length > 5000) {
    return 'Description cannot exceed 5000 characters.';
  }
  if (!ANNOUNCEMENT_CATEGORIES.includes(payload.category)) {
    return 'Category must be Placement, Company Update or General Notice.';
  }
  if (!ANNOUNCEMENT_STATUSES.includes(payload.status)) {
    return 'Status must be draft or published.';
  }
  if (payload.publishAt === 'invalid') {
    return 'Publication date is not a valid date.';
  }
  if (payload.expiresAt === 'invalid') {
    return 'Expiry date is not a valid date.';
  }
  if (payload.expiresAt && payload.publishAt && payload.expiresAt <= payload.publishAt) {
    return 'Expiry date must be after the publication date.';
  }
  return null;
};

export const toAdminAnnouncement = (doc) => {
  if (!doc) return null;
  const source = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(source._id),
    title: source.title || '',
    description: source.description || '',
    category: source.category || 'General Notice',
    publishAt: source.publishAt || null,
    expiresAt: source.expiresAt || null,
    status: source.status || 'draft',
    isActive: source.isActive !== false,
    createdBy: source.createdBy || null,
    createdAt: source.createdAt || null,
    updatedAt: source.updatedAt || null,
  };
};

export const toStudentAnnouncement = (doc) => {
  const announcement = toAdminAnnouncement(doc);
  if (!announcement) return null;
  // Students do not need to know who created a notice or when it was drafted.
  const { createdBy, updatedAt, ...visible } = announcement;
  return visible;
};

/**
 * A student can only see published, active announcements that have started and
 * have not yet expired.
 */
export const studentAnnouncementFilter = (now = new Date()) => ({
  status: 'published',
  isActive: true,
  publishAt: { $lte: now },
  $or: [{ expiresAt: null }, { expiresAt: { $exists: false } }, { expiresAt: { $gt: now } }],
});
