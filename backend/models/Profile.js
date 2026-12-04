import mongoose from 'mongoose';

const cleanStringArray = (values) => {
  if (!Array.isArray(values)) return [];
  return [...new Set(values.map((value) => String(value).trim()).filter(Boolean))];
};

const stringArrayField = {
  type: [String],
  default: [],
  set: cleanStringArray,
};

const profileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: String,
      trim: true,
      maxlength: [80, 'Full name cannot exceed 80 characters'],
      default: '',
    },
    email: {
      type: String,
      lowercase: true,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^[+]?[\d\s()-]{7,20}$/.test(value),
        message: 'Please provide a valid phone number',
      },
    },
    college: {
      type: String,
      trim: true,
      maxlength: [120, 'College name cannot exceed 120 characters'],
      default: '',
    },
    degree: {
      type: String,
      trim: true,
      maxlength: [80, 'Degree cannot exceed 80 characters'],
      default: '',
    },
    department: {
      type: String,
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
      default: '',
    },
    graduationYear: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^\d{4}$/.test(value),
        message: 'Graduation year must be a four-digit year',
      },
    },
    cgpa: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10'],
      default: 0,
    },
    location: {
      type: String,
      trim: true,
      maxlength: [120, 'Location cannot exceed 120 characters'],
      default: '',
    },
    skills: stringArrayField,
    targetCompanies: stringArrayField,
    interests: stringArrayField,
    profileImageUrl: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: (value) => !value || /^https?:\/\/.+/.test(value),
        message: 'Profile image must be a valid URL',
      },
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

export default mongoose.model('Profile', profileSchema);
