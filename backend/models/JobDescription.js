import mongoose from 'mongoose';

const sectionedTextSchema = new mongoose.Schema(
  {
    required: { type: [String], default: [] },
    preferred: { type: [String], default: [] },
    education: { type: [String], default: [] },
    experience: { type: [String], default: [] },
    responsibilities: { type: [String], default: [] },
    other: { type: [String], default: [] },
  },
  { _id: false }
);

const requirementSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    category: { type: String, default: 'custom' },
    group: { type: String, default: 'tools' },
    importance: { type: String, default: 'required' },
    evidence: { type: String, default: '' },
    source: { type: String, default: 'description' },
    confidence: { type: String, default: 'high' },
  },
  { _id: false }
);

const responsibilitySchema = new mongoose.Schema(
  {
    id: { type: String, default: '' },
    text: { type: String, default: '' },
    skills: { type: [String], default: [] },
    source: { type: String, default: 'description' },
  },
  { _id: false }
);

const yearsSchema = new mongoose.Schema(
  {
    minYears: { type: Number, default: null },
    maxYears: { type: Number, default: null },
    raw: { type: String, default: '' },
  },
  { _id: false }
);

const experienceRequirementSchema = new mongoose.Schema(
  {
    id: { type: String, default: '' },
    text: { type: String, default: '' },
    years: { type: yearsSchema, default: () => ({}) },
    importance: { type: String, default: 'required' },
    source: { type: String, default: 'description' },
  },
  { _id: false }
);

const educationRequirementSchema = new mongoose.Schema(
  {
    id: { type: String, default: '' },
    text: { type: String, default: '' },
    degreeLevel: { type: mongoose.Schema.Types.Mixed, default: {} },
    field: { type: mongoose.Schema.Types.Mixed, default: null },
    importance: { type: String, default: 'required' },
    source: { type: String, default: 'description' },
  },
  { _id: false }
);

const jobDescriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, default: '' },
    company: { type: String, default: '' },
    location: { type: String, default: '' },
    employmentType: { type: String, default: '' },
    content: { type: String, required: true },
    contentHash: { type: String, default: '', index: true },
    source: { type: String, enum: ['pasted', 'structured', 'mixed'], default: 'pasted' },
    input: { type: mongoose.Schema.Types.Mixed, default: {} },
    requirements: { type: mongoose.Schema.Types.Mixed, default: {} },
    rawSections: { type: sectionedTextSchema, default: () => ({}) },
    engineVersion: { type: String, default: '' },
    configVersion: { type: String, default: '' },
  },
  { timestamps: true }
);

jobDescriptionSchema.index({ user: 1, createdAt: -1 });
jobDescriptionSchema.index({ user: 1, contentHash: 1, title: 1, company: 1 });

export default mongoose.model('JobDescription', jobDescriptionSchema);
