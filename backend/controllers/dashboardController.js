import Profile from '../models/Profile.js';
import { getLatestResumeForUser } from '../services/resumeService.js';
import { buildDashboardSnapshot } from '../services/dashboardService.js';

/**
 * Legacy dashboard payload kept for backwards compatibility. The personalised
 * Module 6 dashboard uses the section endpoints below.
 */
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

const snapshotResponse = async (req, res, next) => {
  try {
    const snapshot = await buildDashboardSnapshot(req.user._id, req.user);
    res.json({ success: true, ...snapshot });
  } catch (err) {
    next(err);
  }
};

const sectionResponse = (key, extra = {}) => async (req, res, next) => {
  try {
    const snapshot = await buildDashboardSnapshot(req.user._id, req.user);
    res.json({
      success: true,
      generatedAt: snapshot.generatedAt,
      ...extra,
      [key]: snapshot[key],
      ...(key === 'overview'
        ? { careerGoal: snapshot.careerGoal, counts: snapshot.overview.counts }
        : {}),
    });
  } catch (err) {
    next(err);
  }
};

export const getDashboardSnapshot = snapshotResponse;
export const getDashboardOverview = sectionResponse('overview');
export const getResumeProgress = sectionResponse('resume');
export const getJobProgress = sectionResponse('jobs');
export const getSkillProgress = sectionResponse('skills');
export const getInterviewProgress = sectionResponse('interview');
export const getCareerRecommendations = async (req, res, next) => {
  try {
    const snapshot = await buildDashboardSnapshot(req.user._id, req.user);
    res.json({
      success: true,
      generatedAt: snapshot.generatedAt,
      careerGoal: snapshot.careerGoal,
      recommendations: snapshot.recommendations,
    });
  } catch (err) {
    next(err);
  }
};
