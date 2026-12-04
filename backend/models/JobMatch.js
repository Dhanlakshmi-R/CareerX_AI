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
    percentage: { type: Number, required: true },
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
    overallScore: { type: Number, min: 0, max: 100, required: true },
    assessment: { type: String, default: '' },
    summary: { type: String, default: '' },
    scoreBreakdown: { type: [scoreCategorySchema], default: [] },
    requiredSkills: { type: [matchItemSchema], default: [] },
    preferredSkills: { type: [matchItemSchema], default: [] },
    experienceAlignment: { type: [matchItemSchema], default: [] },
    educationAlignment: { type: [matchItemSchema], default: [] },
    responsibilityAlignment: { type: [matchItemSchema], default: [] },
    otherRequirements: { type: [matchItemSchema], default: [] },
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
