import mongoose from 'mongoose';

const skillItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: 'Technical' },
    group: { type: String, default: 'tools' },
    groupLabel: { type: String, default: '' },
    importance: { type: String, default: 'required' },
    source: { type: String, default: '' },
    status: { type: String, default: 'Missing' },
    priority: { type: String, default: 'Medium' },
    whyItMatters: { type: String, default: '' },
    evidence: { type: String, default: '' },
    section: { type: String, default: '' },
    reason: { type: String, default: '' },
    missingEvidence: { type: String, default: '' },
    developmentSuggestion: { type: String, default: '' },
    whyUseful: { type: String, default: '' },
    demonstrated: { type: Boolean, default: false },
    resources: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: false }
);

const gapSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: 'Technical' },
    group: { type: String, default: 'tools' },
    groupLabel: { type: String, default: '' },
    status: { type: String, default: 'Missing' },
    importance: { type: String, default: 'required' },
    priority: { type: String, default: 'Medium' },
    source: { type: String, default: '' },
    whyItMatters: { type: String, default: '' },
    evidence: { type: String, default: '' },
    section: { type: String, default: '' },
    reason: { type: String, default: '' },
    missingEvidence: { type: String, default: '' },
    developmentSuggestion: { type: String, default: '' },
    resources: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: false }
);

const requirementSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: 'Technical' },
    group: { type: String, default: 'tools' },
    groupLabel: { type: String, default: '' },
    importance: { type: String, default: 'required' },
    source: { type: String, default: '' },
    why: { type: String, default: '' },
    whyItMatters: { type: String, default: '' },
    status: { type: String, default: 'Missing' },
    priority: { type: String, default: 'Medium' },
    evidence: { type: String, default: '' },
    section: { type: String, default: '' },
    reason: { type: String, default: '' },
    demonstrated: { type: Boolean, default: false },
    confidence: { type: String, default: 'medium' },
    missingEvidence: { type: String, default: '' },
    developmentSuggestion: { type: String, default: '' },
    resources: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: false }
);

const progressSummarySchema = new mongoose.Schema(
  {
    totalItems: { type: Number, default: 0 },
    completed: { type: Number, default: 0 },
    inProgress: { type: Number, default: 0 },
    notStarted: { type: Number, default: 0 },
    completionPercent: { type: Number, default: 0 },
  },
  { _id: false }
);

const metricCategorySchema = new mongoose.Schema(
  {
    category: { type: String, default: '' },
    identified: { type: Number, default: 0 },
    missing: { type: Number, default: 0 },
    developing: { type: Number, default: 0 },
    gapCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const metricsSchema = new mongoose.Schema(
  {
    totalIdentifiedSkills: { type: Number, default: 0 },
    requiredCount: { type: Number, default: 0 },
    preferredCount: { type: Number, default: 0 },
    professionalCount: { type: Number, default: 0 },
    strongCount: { type: Number, default: 0 },
    developingCount: { type: Number, default: 0 },
    missingCount: { type: Number, default: 0 },
    uncertainCount: { type: Number, default: 0 },
    totalGaps: { type: Number, default: 0 },
    highPriorityGaps: { type: Number, default: 0 },
    preferredOpportunities: { type: Number, default: 0 },
    categoryDistribution: { type: [metricCategorySchema], default: [] },
    roadmap: { type: progressSummarySchema, default: () => ({}) },
  },
  { _id: false }
);

const skillGapAnalysisSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true, index: true },
    jobMatch: { type: mongoose.Schema.Types.ObjectId, ref: 'JobMatch', default: null, index: true },
    jobDescription: { type: mongoose.Schema.Types.ObjectId, ref: 'JobDescription', default: null },
    targetRole: { type: String, required: true },
    roleId: { type: String, default: '' },
    roleSummary: { type: String, default: '' },
    requirementsSource: {
      type: String,
      enum: ['job-match', 'role-catalog', 'manual'],
      default: 'role-catalog',
    },
    jobTitle: { type: String, default: '' },
    company: { type: String, default: '' },
    resumeVersion: { type: String, default: '' },
    resumeSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    resumeContentHash: { type: String, default: '' },
    requirementsHash: { type: String, default: '' },
    inputHash: { type: String, default: '', index: true },
    engine: { type: String, default: 'rule-based' },
    version: { type: String, default: '' },
    configVersion: { type: String, default: '' },
    algorithmVersion: { type: String, default: '' },
    aiGenerated: { type: Boolean, default: false },
    jobRequirements: { type: mongoose.Schema.Types.Mixed, default: {} },
    currentSkills: { type: [skillItemSchema], default: [] },
    strongSkills: { type: [requirementSchema], default: [] },
    developingSkills: { type: [requirementSchema], default: [] },
    missingSkills: { type: [requirementSchema], default: [] },
    uncertainSkills: { type: [requirementSchema], default: [] },
    recommendedSkills: { type: [skillItemSchema], default: [] },
    prioritizedGaps: { type: [gapSchema], default: [] },
    learningRoadmap: { type: mongoose.Schema.Types.Mixed, default: {} },
    metrics: { type: metricsSchema, default: () => ({}) },
    summary: { type: String, default: '' },
    limitationNote: { type: String, default: '' },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

skillGapAnalysisSchema.index({ user: 1, createdAt: -1 });
skillGapAnalysisSchema.index({ user: 1, resume: 1, createdAt: -1 });
skillGapAnalysisSchema.index({ user: 1, jobMatch: 1, createdAt: -1 });
skillGapAnalysisSchema.index({ user: 1, inputHash: 1, algorithmVersion: 1 });

export default mongoose.model('SkillGapAnalysis', skillGapAnalysisSchema);
