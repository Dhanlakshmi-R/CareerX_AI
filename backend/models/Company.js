import mongoose from 'mongoose';

const companyRoleSchema = new mongoose.Schema(
  {
    roleId: { type: String, required: true },
    title: { type: String, default: '' },
    focus: { type: String, default: '' },
  },
  { _id: false }
);

const sourceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    url: { type: String, default: '' },
    type: {
      type: String,
      enum: ['official-website', 'official-careers', 'public-report', 'user-provided'],
      default: 'official-website',
    },
  },
  { _id: false }
);

const companyLogoSchema = new mongoose.Schema(
  {
    initials: { type: String, default: '', trim: true, maxlength: 3 },
    color: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const hiringInformationSchema = new mongoose.Schema(
  {
    eligibility: { type: String, default: '' },
    eligibleBranches: { type: [String], default: [] },
    eligibleYears: { type: [String], default: [] },
    hiringRounds: { type: [String], default: [] },
    selectionProcess: { type: String, default: '' },
  },
  { _id: false }
);

const requiredSkillsSchema = new mongoose.Schema(
  {
    programmingLanguages: { type: [String], default: [] },
    technicalSkills: { type: [String], default: [] },
    coreSubjects: { type: [String], default: [] },
    toolsAndTechnologies: { type: [String], default: [] },
  },
  { _id: false }
);

const resourceSchema = new mongoose.Schema(
  {
    label: { type: String, default: '', trim: true },
    url: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const preparationTopicsSchema = new mongoose.Schema(
  {
    importantConcepts: { type: [String], default: [] },
    topicsToStudy: { type: [String], default: [] },
    interviewTips: { type: [String], default: [] },
    resources: { type: [resourceSchema], default: [] },
  },
  { _id: false }
);

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    logo: { type: companyLogoSchema, default: () => ({}) },
    industry: { type: String, default: '' },
    website: { type: String, default: '' },
    location: { type: String, default: '' },
    headquarters: { type: String, default: '' },
    description: { type: String, default: '' },
    overview: { type: String, default: '' },
    productsAndServices: { type: [String], default: [] },
    technologyAreas: { type: [String], default: [] },
    roles: { type: [companyRoleSchema], default: [] },
    hiringInformation: { type: hiringInformationSchema, default: () => ({}) },
    requiredSkills: { type: requiredSkillsSchema, default: () => ({}) },
    preparationTopics: { type: preparationTopicsSchema, default: () => ({}) },
    officialCareersUrl: { type: String, default: '' },
    sources: { type: [sourceSchema], default: [] },
    // public-overview: curated from official public pages.
    // user-provided: added by a signed-in user and clearly labelled.
    verificationStatus: {
      type: String,
      enum: ['public-overview', 'user-provided', 'inactive'],
      default: 'user-provided',
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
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

companySchema.index({ createdBy: 1, name: 1 });
companySchema.index({ industry: 1 });
companySchema.index({ 'roles.roleId': 1 });
companySchema.index({ verificationStatus: 1, name: 1 });

export default mongoose.model('Company', companySchema);
