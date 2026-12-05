import mongoose from 'mongoose';

const matchItemSchema = new mongoose.Schema(
  {
    requirement: { type: String, required: true },
    category: { type: String, default: '' },
    importance: { type: String, default: 'required' },
    status: { type: String, default: 'Missing' },
    evidence: { type: String, default: '' },
    explanation: { type: String, default: '' },
    confidence: { type: String, default: 'high' },
    source: { type: String, default: '' },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    issue: { type: String, default: '' },
    requirement: { type: String, default: '' },
    evidence: { type: String, default: '' },
    why: { type: String, default: '' },
    action: { type: String, required: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  },
  { _id: false }
);

const scoreCategorySchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    score: { type: Number, required: true },
    max: { type: Number, required: true },
    // A category the employer did not specify is not scored: percentage is
    // null and the category is excluded from the weighted overall score.
    percentage: { type: Number, default: null },
    ratio: { type: Number, default: null },
    applicable: { type: Boolean, default: true },
    status: { type: String, default: 'Not Specified' },
    details: { type: [String], default: [] },
  },
  { _id: false }
);

const jobMatchSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
    jobDescription: { type: mongoose.Schema.Types.ObjectId, ref: 'JobDescription', required: true },
    jobTitle: { type: String, default: '' },
    companyName: { type: String, default: '' },
    jobDescriptionHash: { type: String, default: '' },
    resumeContentHash: { type: String, default: '' },
    engine: { type: String, default: 'rule-based' },
    version: { type: String, default: '' },
    configVersion: { type: String, default: '' },
    aiGenerated: { type: Boolean, default: false },
    // null when the job description does not contain enough specific
    // requirements to calculate a meaningful score.
    overallScore: { type: Number, min: 0, max: 100, default: null },
    assessment: { type: String, default: '' },
    insufficientInformation: { type: Boolean, default: false },
    applicableWeight: { type: Number, default: 0 },
    summary: { type: String, default: '' },
    scoreBreakdown: { type: [scoreCategorySchema], default: [] },
    requiredSkills: { type: [matchItemSchema], default: [] },
    preferredSkills: { type: [matchItemSchema], default: [] },
    experienceAlignment: { type: [matchItemSchema], default: [] },
    educationAlignment: { type: [matchItemSchema], default: [] },
    responsibilityAlignment: { type: [matchItemSchema], default: [] },
    otherRequirements: { type: [matchItemSchema], default: [] },
    experienceDetected: { type: mongoose.Schema.Types.Mixed, default: {} },
    educationDetected: { type: mongoose.Schema.Types.Mixed, default: {} },
    missingRequirements: { type: [matchItemSchema], default: [] },
    recommendations: { type: [recommendationSchema], default: [] },
    jobSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    resumeSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    resumeSkills: { type: [mongoose.Schema.Types.Mixed], default: [] },
    limitationNote: { type: String, default: '' },
  },
  { timestamps: true }
);

jobMatchSchema.index({ user: 1, createdAt: -1 });
jobMatchSchema.index({ user: 1, resume: 1, jobDescription: 1, version: 1, configVersion: 1 });

export default mongoose.model('JobMatch', jobMatchSchema);
