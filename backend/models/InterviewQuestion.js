import mongoose from 'mongoose';

export const QUESTION_CATEGORIES = Object.freeze(['Technical', 'Coding', 'Aptitude', 'HR']);
export const QUESTION_DIFFICULTIES = Object.freeze(['Beginner', 'Intermediate', 'Advanced']);

const interviewQuestionSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    question: { type: String, required: true, trim: true, maxlength: 1000 },
    category: {
      type: String,
      enum: QUESTION_CATEGORIES,
      default: 'Technical',
      index: true,
    },
    round: { type: String, default: '', trim: true, maxlength: 120 },
    difficulty: {
      type: String,
      enum: QUESTION_DIFFICULTIES,
      default: 'Intermediate',
      index: true,
    },
    answer: { type: String, default: '', maxlength: 6000 },
    expectedConcepts: { type: [String], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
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

interviewQuestionSchema.index({ company: 1, createdAt: -1 });
interviewQuestionSchema.index({ company: 1, category: 1, difficulty: 1 });

export default mongoose.model('InterviewQuestion', interviewQuestionSchema);
