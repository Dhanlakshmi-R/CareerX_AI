import mongoose from 'mongoose';
import JobDescription from '../models/JobDescription.js';
import JobMatch from '../models/JobMatch.js';
import Resume from '../models/Resume.js';
import { parseJobDescription } from '../services/jobDescriptionService.js';
import { buildJobMatch, toSkillGapContext } from '../services/jobMatchService.js';

const MAX_JD_LENGTH = 20000;
const MIN_JD_LENGTH = 80;
const MAX_COMPARE_MATCHES = 4;

const isObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const clean = (value, max = 200) => String(value || '').replace(/\s+/g, ' ').trim().slice(0, max);
const toId = (value) => String(value || '');
const hasText = (value) => String(value || '').trim().length > 0;
const isValidId = (id) => mongoose.isValidObjectId(id);

const validationError = (res, error) =>
  res.status(400).json({ success: false, message: error });

const resolveStructuredInput = (body) => {
  const nested = isObject(body.jobDetails) ? body.jobDetails : {};
  const structured = {
    title: clean(nested.title ?? body.jobTitle ?? body.title),
    company: clean(nested.company ?? body.company ?? body.companyName),
    location: clean(nested.location ?? body.location),
    employmentType: clean(nested.employmentType ?? body.employmentType),
    responsibilities: Array.isArray(nested.responsibilities ?? body.responsibilities)
      ? (nested.responsibilities ?? body.responsibilities).map((item) => clean(item, 600)).filter(Boolean).slice(0, 30)
      : [],
    requiredSkills: Array.isArray(nested.requiredSkills ?? body.requiredSkills)
      ? (nested.requiredSkills ?? body.requiredSkills).map((item) => clean(item, 120)).filter(Boolean).slice(0, 40)
      : [],
    preferredSkills: Array.isArray(nested.preferredSkills ?? body.preferredSkills)
      ? (nested.preferredSkills ?? body.preferredSkills).map((item) => clean(item, 120)).filter(Boolean).slice(0, 40)
      : [],
    experience: clean(nested.experience ?? body.experience, 1000),
    education: clean(nested.education ?? body.education, 1000),
    certifications: Array.isArray(nested.certifications ?? body.certifications)
      ? (nested.certifications ?? body.certifications).map((item) => clean(item, 200)).filter(Boolean).slice(0, 20)
      : [],
  };
  const description = String(body.description ?? body.content ?? body.jdText ?? '').trim();
  return { description, structured };
};

const toParserInput = ({ description, structured }) => ({
  description,
  title: structured.title,
  company: structured.company,
  location: structured.location,
  employmentType: structured.employmentType,
  requiredSkills: structured.requiredSkills,
  preferredSkills: structured.preferredSkills,
  experienceRequirements: structured.experience ? [structured.experience] : [],
  educationRequirements: structured.education ? [structured.education] : [],
  responsibilities: structured.responsibilities,
  certifications: structured.certifications,
  otherRequirements: [],
});

const validateInput = ({ description, structured }) => {
  const structuredText = [
    structured.title,
    structured.company,
    structured.location,
    structured.employmentType,
    structured.responsibilities.join(' '),
    structured.requiredSkills.join(' '),
    structured.preferredSkills.join(' '),
    structured.experience,
    structured.education,
    structured.certifications.join(' '),
  ]
    .join(' ')
    .trim();

  if (!description && !structuredText) {
    return 'Enter a job description or provide job details before analyzing.';
  }
  if (description.length > MAX_JD_LENGTH) {
    return `Job description is too long. Keep it under ${MAX_JD_LENGTH} characters.`;
  }
  const combined = `${description}\n${structuredText}`;
  if (combined.trim().length < MIN_JD_LENGTH) {
    return `Provide a more complete job description (at least ${MIN_JD_LENGTH} characters).`;
  }
  return null;
};

const jobResponse = (job) => {
  const value = job.toObject ? job.toObject() : { ...job };
  return {
    ...value,
    id: toId(value._id),
    description: value.content,
    engineVersion: value.engineVersion || value.engine || value.version || '',
    configVersion: value.configVersion || value.version || '',
  };
};

const matchResponse = (match) => {
  const value = match.toObject ? match.toObject() : { ...match };
  return {
    ...value,
    id: toId(value._id),
    resumeId: toId(value.resume),
    jobId: toId(value.jobDescription),
    version: value.version || value.engineVersion || '',
    configVersion: value.configVersion || '',
  };
};

export const analyzeJobDescription = async (req, res) => {
  try {
    const input = resolveStructuredInput(req.body || {});
    const error = validateInput(input);
    if (error) return validationError(res, error);

    const parsed = parseJobDescription(toParserInput(input));
    res.json({
      success: true,
      ...parsed,
      extractedText: parsed.content,
    });
  } catch (error) {
    console.error('Analyze JD error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, message: error.message || 'Unable to analyze the job description.' });
  }
};

export const saveJobDescription = async (req, res) => {
  try {
    const input = resolveStructuredInput(req.body || {});
    const error = validateInput(input);
    if (error) return validationError(res, error);

    const parsed = parseJobDescription(toParserInput(input));
    const job = await JobDescription.create({
      user: req.user._id,
      title: parsed.metadata.title,
      company: parsed.metadata.company,
      location: parsed.metadata.location,
      employmentType: parsed.metadata.employmentType,
      content: parsed.content,
      contentHash: parsed.contentHash,
      source: parsed.source,
      input: {
        description: input.description,
        structured: input.structured,
      },
      requirements: parsed.requirements,
      rawSections: parsed.rawSections,
      engineVersion: parsed.engineVersion,
      configVersion: parsed.configVersion,
    });

    res.status(201).json({ success: true, job: jobResponse(job) });
  } catch (error) {
    console.error('Save JD error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, message: error.message || 'Unable to save the job description.' });
  }
};

export const listJobs = async (req, res) => {
  try {
    const jobs = await JobDescription.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, jobs: jobs.map((job) => jobResponse(job)) });
  } catch (error) {
    console.error('List jobs error:', error);
    res.status(500).json({ success: false, message: 'Unable to load saved job descriptions.' });
  }
};

export const getJob = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid job description identifier.' });
    }
    const job = await JobDescription.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!job) return res.status(404).json({ success: false, message: 'Job description not found.' });
    res.json({ success: true, job: jobResponse(job) });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ success: false, message: 'Unable to load the job description.' });
  }
};

export const deleteJob = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid job description identifier.' });
    }
    const job = await JobDescription.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!job) return res.status(404).json({ success: false, message: 'Job description not found.' });
    await JobMatch.deleteMany({ user: req.user._id, jobDescription: job._id });
    res.json({ success: true, message: 'Job description and its matches were removed.' });
  } catch (error) {
    console.error('Delete job error:', error);
    res.status(500).json({ success: false, message: 'Unable to delete the job description.' });
  }
};

const resolveMatchTarget = async (req) => {
  const { resumeId, jobId } = req.body || {};
  if (!hasText(resumeId)) return { error: 'Select an uploaded resume before matching.' };
  if (!isValidId(resumeId)) return { error: 'Invalid resume identifier.' };

  const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
  if (!resume) return { error: 'The selected resume was not found.' };

  const input = resolveStructuredInput(req.body || {});
  const hasJobInput = hasText(input.description) || Object.values(input.structured).some((value) => Array.isArray(value) ? value.length : hasText(value));

  let job = null;
  if (hasText(jobId)) {
    if (!isValidId(jobId)) return { error: 'Invalid job description identifier.' };
    job = await JobDescription.findOne({ _id: jobId, user: req.user._id });
    if (!job) return { error: 'The selected job description was not found.' };
  } else if (hasJobInput) {
    const inputError = validateInput(input);
    if (inputError) return { error: inputError };
    const parsed = parseJobDescription(toParserInput(input));
    job = await JobDescription.create({
      user: req.user._id,
      title: parsed.metadata.title,
      company: parsed.metadata.company,
      location: parsed.metadata.location,
      employmentType: parsed.metadata.employmentType,
      content: parsed.content,
      contentHash: parsed.contentHash,
      source: parsed.source,
      input: { description: input.description, structured: input.structured },
      requirements: parsed.requirements,
      rawSections: parsed.rawSections,
      engineVersion: parsed.engineVersion,
      configVersion: parsed.configVersion,
    });
  }

  if (!job) return { error: 'Select or provide a job description before matching.' };
  return { resume, job };
};

export const analyzeMatch = async (req, res) => {
  try {
    const target = await resolveMatchTarget(req);
    if (target.error) return validationError(res, target.error);

    const result = buildJobMatch({ resume: target.resume, job: target.job });
    res.json({ success: true, result });
  } catch (error) {
    console.error('Analyze match error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, message: error.message || 'Unable to compare the resume with this job.' });
  }
};

export const saveMatch = async (req, res) => {
  try {
    const target = await resolveMatchTarget(req);
    if (target.error) return validationError(res, target.error);

    const result = buildJobMatch({ resume: target.resume, job: target.job });
    const payload = {
      jobTitle: result.jobSnapshot.title,
      companyName: result.jobSnapshot.company,
      jobDescriptionHash: result.jobDescriptionHash,
      resumeContentHash: result.resumeContentHash,
      engine: result.engine,
      version: result.version,
      configVersion: result.configVersion,
      aiGenerated: result.aiGenerated,
      overallScore: result.overallScore,
      assessment: result.assessment,
      insufficientInformation: result.insufficientInformation,
      applicableWeight: result.applicableWeight,
      summary: result.summary,
      scoreBreakdown: result.scoreBreakdown,
      requiredSkills: result.requiredSkills,
      preferredSkills: result.preferredSkills,
      experienceAlignment: result.experienceAlignment,
      educationAlignment: result.educationAlignment,
      responsibilityAlignment: result.responsibilityAlignment,
      otherRequirements: result.otherRequirements,
      experienceDetected: result.experienceDetected,
      educationDetected: result.educationDetected,
      missingRequirements: result.missingRequirements,
      recommendations: result.recommendations,
      jobSnapshot: result.jobSnapshot,
      resumeSnapshot: result.resumeSnapshot,
      resumeSkills: result.resumeSkills,
      limitationNote: result.limitationNote,
    };

    // Saving the same unchanged analysis again updates the existing report
    // instead of adding a duplicate entry to history and the dashboard average.
    const existing = await JobMatch.findOne({
      user: req.user._id,
      resume: target.resume._id,
      jobDescription: target.job._id,
      resumeContentHash: result.resumeContentHash,
      jobDescriptionHash: result.jobDescriptionHash,
      version: result.version,
      configVersion: result.configVersion,
    });

    if (existing) {
      existing.set(payload);
      await existing.save();
      return res.json({ success: true, reused: true, match: matchResponse(existing) });
    }

    const match = await JobMatch.create({
      user: req.user._id,
      resume: target.resume._id,
      jobDescription: target.job._id,
      ...payload,
    });

    res.status(201).json({ success: true, reused: false, match: matchResponse(match) });
  } catch (error) {
    console.error('Save match error:', error);
    const status = error.statusCode || 500;
    res.status(status).json({ success: false, message: error.message || 'Unable to save the match report.' });
  }
};

export const listMatches = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (hasText(req.query.resumeId)) {
      if (!isValidId(req.query.resumeId)) {
        return res.status(400).json({ success: false, message: 'Invalid resume identifier.' });
      }
      filter.resume = req.query.resumeId;
    }
    if (hasText(req.query.jobId)) {
      if (!isValidId(req.query.jobId)) {
        return res.status(400).json({ success: false, message: 'Invalid job description identifier.' });
      }
      filter.jobDescription = req.query.jobId;
    }

    const matches = await JobMatch.find(filter)
      .select(
        'resume jobDescription jobTitle companyName jobDescriptionHash resumeContentHash version configVersion overallScore assessment summary createdAt updatedAt'
      )
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ success: true, matches: matches.map((match) => matchResponse(match)) });
  } catch (error) {
    console.error('List matches error:', error);
    res.status(500).json({ success: false, message: 'Unable to load match history.' });
  }
};

export const getMatch = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid match report identifier.' });
    }
    const match = await JobMatch.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!match) return res.status(404).json({ success: false, message: 'Match report not found.' });
    res.json({ success: true, match: matchResponse(match) });
  } catch (error) {
    console.error('Get match error:', error);
    res.status(500).json({ success: false, message: 'Unable to load the match report.' });
  }
};

export const deleteMatch = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid match report identifier.' });
    }
    const match = await JobMatch.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!match) return res.status(404).json({ success: false, message: 'Match report not found.' });
    res.json({ success: true, message: 'Match report removed.' });
  } catch (error) {
    console.error('Delete match error:', error);
    res.status(500).json({ success: false, message: 'Unable to delete the match report.' });
  }
};

export const getSkillGapContext = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid match report identifier.' });
    }
    const match = await JobMatch.findOne({ _id: req.params.id, user: req.user._id }).lean();
    if (!match) return res.status(404).json({ success: false, message: 'Match report not found.' });
    res.json({ success: true, context: toSkillGapContext(match) });
  } catch (error) {
    console.error('Skill gap context error:', error);
    res.status(500).json({ success: false, message: 'Unable to load the skill gap context.' });
  }
};

export const compareMatches = async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids)
      ? req.body.ids.filter((id) => isValidId(id)).slice(0, MAX_COMPARE_MATCHES)
      : [];
    if (ids.length < 2) {
      return validationError(res, 'Select at least two valid match reports to compare.');
    }
    const matches = await JobMatch.find({ _id: { $in: ids }, user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(MAX_COMPARE_MATCHES)
      .lean();
    if (matches.length < 2) {
      return validationError(res, 'At least two selected match reports were not found.');
    }
    res.json({
      success: true,
      matches: matches.map((match) => ({
        ...matchResponse(match),
        comparison: {
          createdAt: match.createdAt,
          resumeFileName: match.resumeSnapshot?.originalFileName || 'Resume',
          jobTitle: match.jobTitle,
          company: match.companyName,
          overallScore: match.overallScore,
          requiredMatched: (match.requiredSkills || []).filter(
            (item) => item.status === 'Matched'
          ).length,
          requiredMissing: (match.requiredSkills || []).filter(
            (item) => item.status === 'Missing'
          ).length,
          partial: (match.requiredSkills || []).filter(
            (item) => item.status === 'Partially Matched'
          ).length,
          resumeHash: match.resumeContentHash,
          jobHash: match.jobDescriptionHash,
          engine: `${match.engine}/${match.version}/${match.configVersion}`,
        },
      })),
    });
  } catch (error) {
    console.error('Compare matches error:', error);
    res.status(500).json({ success: false, message: 'Unable to compare match reports.' });
  }
};
