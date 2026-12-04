import Profile from '../models/Profile.js';
import { getLatestResumeForUser } from '../services/resumeService.js';

export const getDashboard = async (req, res, next) => {
  try {
    const [profile, resume] = await Promise.all([
      Profile.findOne({ user: req.user._id }).lean(),
      getLatestResumeForUser(req.user._id),
    ]);
    res.json({
      user: req.user,
      profile: profile || null,
      hasResume: !!resume,
    });
  } catch (err) {
    next(err);
  }
};
