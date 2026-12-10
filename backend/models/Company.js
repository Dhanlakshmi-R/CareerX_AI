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

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    industry: { type: String, default: '' },
    website: { type: String, default: '' },
    headquarters: { type: String, default: '' },
    description: { type: String, default: '' },
    overview: { type: String, default: '' },
    productsAndServices: { type: [String], default: [] },
    technologyAreas: { type: [String], default: [] },
    roles: { type: [companyRoleSchema], default: [] },
    officialCareersUrl: { type: String, default: '' },
    sources: { type: [sourceSchema], default: [] },
    // public-overview: curated from official public pages.
    // user-provided: added by a signed-in user and clearly labelled.
    verificationStatus: {
      type: String,
      enum: ['public-overview', 'user-provided'],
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

export default mongoose.model('Company', companySchema);
