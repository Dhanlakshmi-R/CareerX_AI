import mongoose from 'mongoose';

/**
 * Announcements published by the CareerX admin team.
 *
 * Visibility is decided on the server: students only ever receive records that
 * are published, active and inside their publication window. Draft and expired
 * records stay in MongoDB for the admin but are never exposed to students.
 */
const announcementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Announcement title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Announcement description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      enum: {
        values: ['Placement', 'Company Update', 'General Notice'],
        message: 'Category must be Placement, Company Update or General Notice',
      },
      default: 'General Notice',
      index: true,
    },
    publishAt: {
      type: Date,
      required: [true, 'Publication date is required'],
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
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

announcementSchema.index({ status: 1, isActive: 1, publishAt: -1 });
announcementSchema.index({ expiresAt: 1 });

export default mongoose.model('Announcement', announcementSchema);
