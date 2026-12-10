import mongoose from 'mongoose';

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
    source: { type: String, default: '' },
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    engine: { type: String, default: 'rule-based' },
    algorithmVersion: { type: String, default: '' },
    aiGenerated: { type: Boolean, default: false },
    qualityScore: { type: Number, min: 0, max: 100, default: 0 },
    dimensions: { type: mongoose.Schema.Types.Mixed, default: {} },
    didWell: { type: [String], default: [] },
    missingConcepts: { type: [String], default: [] },
    issues: { type: [String], default: [] },
    suggestions: { type: [String], default: [] },
    expectedConcepts: { type: [String], default: [] },
    betterResponse: { type: String, default: '' },
    answerWordCount: { type: Number, default: 0 },
    answerPreview: { type: String, default: '' },
  },
  { _id: false }
);

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true },
    answer: { type: String, default: '' },
    submittedAt: { type: Date, default: Date.now },
    evaluation: { type: evaluationSchema, default: null },
  },
  { _id: false }
);

const mockInterviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    preparation: { type: mongoose.Schema.Types.ObjectId, ref: 'InterviewPreparation', default: null, index: true },
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    companySnapshot: { type: mongoose.Schema.Types.Mixed, default: {} },
    roleId: { type: String, default: '' },
    targetRole: { type: String, required: true },
    interviewType: { type: String, default: 'technical' },
    difficulty: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Intermediate' },
    questionCount: { type: Number, default: 0 },
    questions: { type: [questionSchema], default: [] },
    currentQuestionIndex: { type: Number, default: 0 },
    submittedAnswers: { type: [answerSchema], default: [] },
    overallScore: { type: Number, min: 0, max: 100, default: null },
    performanceReport: { type: mongoose.Schema.Types.Mixed, default: {} },
    evaluationEngine: { type: String, default: 'rule-based' },
    algorithmVersion: { type: String, default: '' },
    aiGenerated: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['in-progress', 'completed'],
      default: 'in-progress',
      index: true,
    },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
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

mockInterviewSchema.index({ user: 1, createdAt: -1 });
mockInterviewSchema.index({ user: 1, preparation: 1, createdAt: -1 });
mockInterviewSchema.index({ user: 1, company: 1, createdAt: -1 });

export default mongoose.model('MockInterview', mockInterviewSchema);
