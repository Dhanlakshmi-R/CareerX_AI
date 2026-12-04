import Resume from '../models/Resume.js';

export const getLatestResumeForUser = (userId, { lean = true } = {}) => {
  const query = Resume.findOne({ user: userId }).sort({ createdAt: -1, _id: -1 });
  return lean ? query.lean() : query;
};

export const getLatestSkillsForUser = async (userId) => {
  const resume = await getLatestResumeForUser(userId);
  return resume?.detectedSkills || [];
};

export const toResumeSummary = (resume) => {
  if (!resume) return null;
  const source = resume.toObject ? resume.toObject() : resume;
  return {
    id: source._id,
    source: source.source || 'upload',
    originalFileName: source.originalFileName || '',
    fileType: source.fileType || '',
    fileSize: source.fileSize || 0,
    analysisStatus: source.analysisStatus,
    score: source.analysis?.overallScore ?? null,
    assessment: source.analysis?.assessment || '',
    analysisVersion: source.analysis?.version || '',
    configVersion: source.analysis?.configVersion || '',
    contentHash: source.analysis?.contentHash || source.contentHash || '',
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
  };
};

/** Client-facing resume detail without private storage paths, raw text or owner ids. */
export const toResumeDetail = (resume) => {
  const source = resume.toObject ? resume.toObject() : resume;
  const { storedFileName, extractedText, user, __v, ...detail } = source;
  return detail;
};
