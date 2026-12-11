import mongoose from 'mongoose';
import User from '../models/User.js';
import Profile from '../models/Profile.js';
import Feedback from '../models/Feedback.js';

const validationError = (res, message, status = 400) => res.status(status).json({ success: false, message });

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toStudentSummary = (student, profile) => ({
  id: String(student._id),
  name: student.name,
  email: student.email,
  status: student.status,
  role: student.role,
  createdAt: student.createdAt,
  updatedAt: student.updatedAt,
  college: profile?.college || null,
  degree: profile?.degree || null,
  department: profile?.department || null,
  graduationYear: profile?.graduationYear || null,
});

/**
 * Get all students with pagination, search, status, department and graduation
 * year filters. Passwords and token versions are never selected.
 */
export const getStudents = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all');
    const department = String(req.query.department || '').trim();
    const graduationYear = String(req.query.graduationYear || '').trim();

    const filter = { role: 'student' };

    if (status === 'inactive') {
      filter.status = { $ne: 'active' };
    } else if (['active', 'suspended', 'deactivated'].includes(status)) {
      filter.status = status;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }

    // Department and graduation year live on the linked Profile document, so
    // resolve the matching students first and constrain the user query by ids.
    if (department || graduationYear) {
      const profileFilter = {};
      if (department) profileFilter.department = new RegExp(`^${escapeRegex(department)}$`, 'i');
      if (graduationYear) profileFilter.graduationYear = graduationYear;
      const profileUsers = await Profile.find(profileFilter).select('user').lean();
      filter._id = { $in: profileUsers.map((profile) => profile.user) };
    }

    const [students, total, totalStudents, activeStudents] = await Promise.all([
      User.find(filter)
        .select('-password -tokenVersion')
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', status: 'active' }),
    ]);

    const profiles = await Profile.find({ user: { $in: students.map((student) => student._id) } })
      .select('user college degree department graduationYear')
      .lean();
    const profileMap = new Map(profiles.map((profile) => [String(profile.user), profile]));

    const enrichedStudents = students.map((student) =>
      toStudentSummary(student, profileMap.get(String(student._id)))
    );

    return res.json({
      success: true,
      students: enrichedStudents,
      total,
      page,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      summary: {
        total: totalStudents,
        active: activeStudents,
        inactive: totalStudents - activeStudents,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Directory totals plus the distinct department / graduation year values used
 * to populate the admin filters.
 */
export const getStudentStats = async (req, res, next) => {
  try {
    const [total, active, departments, graduationYears] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      User.countDocuments({ role: 'student', status: 'active' }),
      Profile.distinct('department', { department: { $ne: '' } }),
      Profile.distinct('graduationYear', { graduationYear: { $ne: '' } }),
    ]);

    return res.json({
      success: true,
      total,
      active,
      inactive: total - active,
      departments: departments.filter(Boolean).sort((a, b) => a.localeCompare(b)),
      graduationYears: graduationYears
        .filter(Boolean)
        .sort((a, b) => Number(b) - Number(a)),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Individual student profile for the admin detail view.
 */
export const getStudentDetail = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.studentId)) {
      return validationError(res, 'Invalid student identifier.');
    }

    const student = await User.findOne({ _id: req.params.studentId, role: 'student' })
      .select('-password -tokenVersion')
      .lean();

    if (!student) {
      return validationError(res, 'Student not found.', 404);
    }

    const profile = await Profile.findOne({ user: student._id }).lean();

    return res.json({
      success: true,
      student: toStudentSummary(student, profile),
      profile: profile
        ? {
            college: profile.college || '',
            degree: profile.degree || '',
            department: profile.department || '',
            graduationYear: profile.graduationYear || '',
            cgpa: profile.cgpa ?? null,
            phone: profile.phone || '',
            location: profile.location || '',
            skills: Array.isArray(profile.skills) ? profile.skills : [],
            targetCompanies: Array.isArray(profile.targetCompanies) ? profile.targetCompanies : [],
            interests: Array.isArray(profile.interests) ? profile.interests : [],
            profileImageUrl: profile.profileImageUrl || '',
          }
        : null,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Update student status (active, suspended, deactivated).
 *
 * Deactivating a student also bumps the token version so any existing session
 * stops working immediately; the auth middleware additionally rejects
 * non-active accounts on every request.
 */
export const updateStudentStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.studentId)) {
      return validationError(res, 'Invalid student identifier.');
    }

    const { status } = req.body;
    const validStatuses = ['active', 'suspended', 'deactivated'];

    if (!validStatuses.includes(status)) {
      return validationError(res, 'Invalid status. Must be: active, suspended, or deactivated.');
    }

    const update = { $set: { status } };
    if (status !== 'active') update.$inc = { tokenVersion: 1 };

    const student = await User.findOneAndUpdate(
      { _id: req.params.studentId, role: 'student' },
      update,
      { new: true, runValidators: true }
    )
      .select('-password -tokenVersion')
      .lean();

    if (!student) {
      return validationError(res, 'Student not found.', 404);
    }

    return res.json({
      success: true,
      student: toStudentSummary(student),
      message: `Student status updated to ${status}.`,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Delete student account (admin only) together with its profile and feedback
 * records so the admin lists and analytics never show orphaned data.
 */
export const deleteStudent = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.studentId)) {
      return validationError(res, 'Invalid student identifier.');
    }

    const student = await User.findOneAndDelete({
      _id: req.params.studentId,
      role: 'student',
    });

    if (!student) {
      return validationError(res, 'Student not found.', 404);
    }

    await Promise.all([
      Profile.deleteOne({ user: req.params.studentId }),
      Feedback.deleteMany({ student: req.params.studentId }),
    ]);

    return res.json({ success: true, message: 'Student account deleted successfully.' });
  } catch (error) {
    return next(error);
  }
};