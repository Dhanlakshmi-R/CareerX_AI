import mongoose from 'mongoose';

const sectionSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    detected: { type: Boolean, default: false },
    quality: {
      type: String,
      enum: ['good', 'basic', 'weak', 'empty', 'missing'],
      default: 'missing',
    },
    evidence: { type: String, default: '' },
    start: { type: Number, default: -1 },
    end: { type: Number, default: -1 },
  },
  { _id: false }
);

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    canonical: { type: String, required: true },
    category: {
      type: String,
      enum: ['programming', 'frameworks', 'databases', 'tools', 'dataAi', 'soft'],
      required: true,
    },
    group: {
      type: String,
      enum: ['programming', 'frameworks', 'databases', 'tools', 'soft'],
      required: true,
    },
    evidence: { type: String, default: '' },
    // Where the skill was found, so "mentioned" and "demonstrated" can differ.
    sectionKey: { type: String, default: '' },
  },
  { _id: false }
);

const breakdownSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    score: { type: Number, required: true },
    max: { type: Number, required: true },
    weight: { type: Number, required: true },
    percentage: { type: Number, required: true },
    details: { type: [String], default: [] },
  },
  { _id: false }
);

const findingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    explanation: { type: String, default: '' },
    evidence: { type: String, default: '' },
    whyItMatters: { type: String, default: '' },
    suggestion: { type: String, default: '' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    section: { type: String, default: '' },
  },
  { _id: false }
);

const elementSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    element: { type: String, required: true },
    status: { type: String, enum: ['present', 'incomplete', 'missing'], default: 'missing' },
    detected: { type: String, default: '' },
    missing: { type: String, default: '' },
    suggestion: { type: String, default: '' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    issue: { type: String, default: '' },
    why: { type: String, default: '' },
    action: { type: String, required: true },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    section: { type: String, default: '' },
  },
  { _id: false }
);

const sectionDetailSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    detected: { type: Boolean, default: false },
    status: { type: String, enum: ['present', 'partial', 'missing', 'uncertain'], default: 'missing' },
    evidence: { type: String, default: '' },
    observations: { type: [String], default: [] },
    suggestion: { type: String, default: '' },
  },
  { _id: false }
);

const checklistSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    relatedSection: { type: String, default: '' },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    done: { type: Boolean, default: false },
    doneAt: { type: Date, default: null },
  },
  { _id: false }
);

const analysisSchema = new mongoose.Schema(
  {
    engine: { type: String, default: 'rule-based' },
    version: { type: String, default: '1.1.0' },
    configVersion: { type: String, default: '1.1.0' },
    aiGenerated: { type: Boolean, default: false },
    analyzedAt: { type: Date, default: Date.now },
    contentHash: { type: String, default: '' },
    overallScore: { type: Number, min: 0, max: 100, required: true },
    assessment: { type: String, default: '' },
    summary: { type: String, default: '' },
    scoreBreakdown: { type: [breakdownSchema], default: [] },
    strengths: { type: [String], default: [] },
    weaknesses: { type: [String], default: [] },
    findings: { type: [findingSchema], default: [] },
    missingElements: { type: [String], default: [] },
    missingElementDetails: { type: [elementSchema], default: [] },
    optionalElements: { type: [String], default: [] },
    recommendations: { type: [String], default: [] },
    recommendationDetails: { type: [recommendationSchema], default: [] },
    sectionDetails: { type: [sectionDetailSchema], default: [] },
    checklist: { type: [checklistSchema], default: [] },
    contentMetrics: { type: mongoose.Schema.Types.Mixed, default: {} },
    limitationNote: { type: String, default: '' },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // 'builder' is kept only so historical records stay valid. New resumes are always 'upload'.
    source: {
      type: String,
      enum: ['upload', 'builder'],
      default: 'upload',
    },
    originalFileName: { type: String, default: '' },
    storedFileName: { type: String, default: '' },
    fileType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    extractedText: { type: String, default: '' },
    // Stable hash of normalized extracted text. Used to recognize identical content.
    contentHash: { type: String, default: '' },
    detectedSections: { type: [sectionSchema], default: [] },
    detectedSkills: { type: [skillSchema], default: [] },
    analysis: { type: analysisSchema, default: null },
    analysisStatus: {
      type: String,
      enum: ['uploaded', 'analyzed', 'failed'],
      default: 'uploaded',
    },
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

resumeSchema.index({ user: 1, createdAt: -1 });
resumeSchema.index({ user: 1, contentHash: 1 });

export default mongoose.model('Resume', resumeSchema);
