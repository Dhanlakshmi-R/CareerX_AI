import mongoose from 'mongoose';

const companyRoleSchema = new mongoose.Schema(
  {
    roleId: { type: String, required: true },
    title: { type: String, default: '' },
    focus: { type: String, default: '' },
  },
  { _id: false }
);

const companySourceSchema = new mongoose.Schema(
  {
    label: { type: String, default: '' },
    url: { type: String, default: '' },
    type: { type: String, default: '' },
  },
  { _id: false }
);

const topicSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: '' },
    importance: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    explanation: { type: String, default: '' },
    keyConcepts: { type: [String], default: [] },
    exampleQuestions: { type: [String], default: [] },
    practiceActivity: { type: String, default: '' },
    source: { type: String, default: '' },
    companyContext: { type: String, default: '' },
  },
  { _id: false }
);

const topicGroupSchema = new mongoose.Schema(
  {
    category: { type: String, required: true },
    topics: { type: [topicSchema], default: [] },
  },
  { _id: false }
);

const roundSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    purpose: { type: String, default: '' },
    topics: { type: [String], default: [] },
    skillsEvaluated: { type: [String], default: [] },
    exampleQuestions: { type: [String], default: [] },
    preparationTips: { type: [String], default: [] },
    source: { type: String, default: 'general-preparation-guidance' },
  },
  { _id: false }
);

const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    category: { type: String, default: '' },
    interviewType: { type: String, default: 'technical' },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Intermediate' },
    evaluates: { type: String, default: '' },
    expectedConcepts: { type: [String], default: [] },
    hint: { type: String, default: '' },
    answer: { type: String, default: '' },
    round: { type: String, default: '' },
    source: { type: String, default: '' },
  },
  { _id: false }
);

const progressSchema = new mongoose.Schema(
  {
    itemId: { type: String, required: true },
    itemType: { type: String, enum: ['topic', 'round'], default: 'topic' },
    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Completed'],
      default: 'Not Started',
    },
    notes: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const countSchema = new mongoose.Schema(
  {
    totalTopics: { type: Number, default: 0 },
    completedTopics: { type: Number, default: 0 },
    inProgressTopics: { type: Number, default: 0 },
    notStartedTopics: { type: Number, default: 0 },
    topicCompletionPercent: { type: Number, default: 0 },
    totalRounds: { type: Number, default: 0 },
    completedRounds: { type: Number, default: 0 },
  },
  { _id: false }
);

const interviewPreparationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    companySnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    roleId: { type: String, default: '' },
    targetRole: { type: String, required: true },
    roleSummary: { type: String, default: '' },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', default: null, index: true },
    resumeSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    jobMatch: { type: mongoose.Schema.Types.ObjectId, ref: 'JobMatch', default: null, index: true },
    jobSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    skillGapAnalysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillGapAnalysis',
      default: null,
      index: true,
    },
    skillGapSnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    requirementsSource: {
      type: String,
      enum: ['company-role', 'job-match', 'skill-gap', 'mixed'],
      default: 'company-role',
    },
    inputHash: { type: String, default: '', index: true },
    engine: { type: String, default: 'rule-based' },
    version: { type: String, default: '' },
    configVersion: { type: String, default: '' },
    algorithmVersion: { type: String, default: '' },
    aiGenerated: { type: Boolean, default: false },
    topicGroups: { type: [topicGroupSchema], default: [] },
    interviewRounds: { type: [roundSchema], default: [] },
    questionBank: { type: [questionSchema], default: [] },
    personalization: { type: mongoose.Schema.Types.Mixed, default: {} },
    preparationProgress: { type: [progressSchema], default: [] },
    counts: { type: countSchema, default: () => ({}) },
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

interviewPreparationSchema.index({ user: 1, createdAt: -1 });
interviewPreparationSchema.index({ user: 1, company: 1, roleId: 1, createdAt: -1 });
interviewPreparationSchema.index({ user: 1, inputHash: 1, algorithmVersion: 1 });

export default mongoose.model('InterviewPreparation', interviewPreparationSchema);
