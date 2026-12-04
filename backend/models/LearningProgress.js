import mongoose from 'mongoose';
import { PROGRESS_STATUS, PROGRESS_STATUS_VALUES } from '../config/skillGap.js';

/**
 * One progress record per roadmap task. Keeping progress in a separate
 * collection means a saved analysis (a historical snapshot) is never mutated
 * when the student marks work complete, and previous roadmaps stay readable.
 */
const learningProgressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    analysis: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'SkillGapAnalysis',
      required: true,
      index: true,
    },
    roadmapItemId: { type: String, required: true },
    stageId: { type: String, default: '' },
    stageTitle: { type: String, default: '' },
    taskTitle: { type: String, default: '' },
    skill: { type: String, default: '' },
    status: {
      type: String,
      enum: PROGRESS_STATUS_VALUES,
      default: PROGRESS_STATUS.notStarted,
    },
    notes: { type: String, default: '', maxlength: 1500 },
    startedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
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

learningProgressSchema.index({ analysis: 1, roadmapItemId: 1 }, { unique: true });
learningProgressSchema.index({ user: 1, analysis: 1 });
learningProgressSchema.index({ user: 1, status: 1 });

export default mongoose.model('LearningProgress', learningProgressSchema);
