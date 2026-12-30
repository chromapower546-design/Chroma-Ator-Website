/**
 * Mongoose models for Chroma-Ator.
 * Collections: enquiries, applications, jobs, admins, products, industries, projects
 *
 * All application data lives in MongoDB. Resume files are stored as Buffer
 * values inside the application document (max 5 MB) and are never written to
 * the local filesystem.
 */
const mongoose = require('mongoose');
const { Schema } = mongoose;

// ── Enquiry ──────────────────────────────────────────────────────────────────
const enquirySchema = new Schema({
  name:        { type: String, required: true, trim: true, maxlength: 120 },
  company:     { type: String, default: 'Not specified', trim: true, maxlength: 160 },
  email:       { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  phone:       { type: String, required: true, trim: true, maxlength: 30 },
  city:        { type: String, default: 'Not specified', trim: true, maxlength: 120 },
  product:     { type: String, default: 'General Enquiry', trim: true, maxlength: 160 },
  capacity:    { type: String, default: 'Not specified', trim: true, maxlength: 120 },
  fuel:        { type: String, default: 'Any gaseous fuel', trim: true, maxlength: 120 },
  type:        { type: String, enum: ['quote','contact','distributor','international','service'], default: 'quote' },
  message:     { type: String, default: '', maxlength: 5000 },
  status:      { type: String, enum: ['new','quoted','closed'], default: 'new' },
  adminNotes:  { type: String, default: '', maxlength: 5000 },
  updatedAt:   { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });
enquirySchema.index({ createdAt: -1 });
enquirySchema.index({ status: 1, createdAt: -1 });

// ── Application ───────────────────────────────────────────────────────────────
const applicationSchema = new Schema({
  jobId:              { type: String, default: 'general', trim: true, maxlength: 64 },
  jobTitle:           { type: String, default: 'General Technical Application', trim: true, maxlength: 160 },
  name:               { type: String, required: true, trim: true, maxlength: 120 },
  email:              { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  phone:              { type: String, required: true, trim: true, maxlength: 30 },
  experience:         { type: String, default: 'Not specified', trim: true, maxlength: 120 },
  currentCompany:     { type: String, default: 'Not specified', trim: true, maxlength: 160 },
  coverNote:          { type: String, default: '', maxlength: 5000 },
  hasResume:          { type: Boolean, default: false },
  resumeOriginalName: { type: String, default: null, maxlength: 255 },
  resumeMime:         { type: String, default: null, maxlength: 200 },
  resumeSize:         { type: Number, default: 0 },
  // Excluded from every query unless explicitly selected.
  resumeData:         { type: Buffer, select: false },
  status:             { type: String, enum: ['applied','reviewed','rejected'], default: 'applied' },
  updatedAt:          { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });
applicationSchema.index({ createdAt: -1 });
applicationSchema.index({ status: 1, createdAt: -1 });
applicationSchema.index({ jobId: 1, email: 1 });

// ── Job ───────────────────────────────────────────────────────────────────────
const jobSchema = new Schema({
  title:        { type: String, required: true, trim: true, maxlength: 160 },
  department:   { type: String, default: '', trim: true, maxlength: 80 },
  location:     { type: String, default: '', trim: true, maxlength: 120 },
  description:  { type: String, default: '', maxlength: 5000 },
  responsibilities: { type: [{ type: String, trim: true, maxlength: 300 }], default: [] },
  requirements: { type: String, default: '', maxlength: 5000 },
  salary:       { type: String, default: '', trim: true, maxlength: 80 },
  status:       { type: String, enum: ['open','closed'], default: 'open' },
  updatedAt:    { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });
jobSchema.index({ status: 1, createdAt: -1 });

// ── Product ───────────────────────────────────────────────────────────────────
const productSchema = new Schema({
  slug:         { type: String, required: true, unique: true, trim: true, maxlength: 120 },
  name:         { type: String, required: true, trim: true, maxlength: 200 },
  short:        { type: String, default: '', trim: true, maxlength: 200 },
  group:        { type: String, default: '', trim: true, maxlength: 80 },
  tagline:      { type: String, default: '', maxlength: 400 },
  description:  { type: String, default: '', maxlength: 5000 },
  features:     { type: [String], default: [] },
  fuels:        { type: [String], default: [] },
  applications: { type: [String], default: [] },
  specs:        { type: [{ label: String, value: String, _id: false }], default: [] },
  image:        { type: String, default: '', maxlength: 500 },
  extraImages:  { type: [{ src: String, caption: String, _id: false }], default: [] },
  pesoApproved: { type: Boolean, default: false },
  cpcbApproved: { type: Boolean, default: false },
  order:        { type: Number, default: 0, index: true },
}, { timestamps: true });

// ── Industry ──────────────────────────────────────────────────────────────────
const industrySchema = new Schema({
  slug:     { type: String, required: true, unique: true, trim: true, maxlength: 120 },
  title:    { type: String, required: true, trim: true, maxlength: 200 },
  image:    { type: String, default: '', maxlength: 500 },
  icon:     { type: String, default: '', trim: true, maxlength: 80 },
  desc:     { type: String, default: '', maxlength: 3000 },
  products: { type: [String], default: [] },
  order:    { type: Number, default: 0, index: true },
}, { timestamps: true });

// ── Project ───────────────────────────────────────────────────────────────────
const projectSchema = new Schema({
  key:        { type: String, required: true, unique: true, trim: true, maxlength: 120 },
  title:      { type: String, required: true, trim: true, maxlength: 300 },
  client:     { type: String, default: '', trim: true, maxlength: 200 },
  year:       { type: Number, default: null },
  category:   { type: String, default: '', trim: true, maxlength: 120 },
  summary:    { type: String, default: '', maxlength: 5000 },
  tags:       { type: [String], default: [] },
  image:      { type: String, default: '', maxlength: 500 },
  images:     { type: [String], default: [] },
  highlights: { type: [String], default: [] },
  ongoing:    { type: Boolean, default: false },
  order:      { type: Number, default: 0, index: true },
}, { timestamps: true });

// ── Admin ─────────────────────────────────────────────────────────────────────
const adminSchema = new Schema({
  email:         { type: String, required: true, unique: true, trim: true, lowercase: true, maxlength: 254 },
  password:      { type: String, required: true, maxlength: 512, select: false },
  name:          { type: String, default: 'Admin', trim: true, maxlength: 120 },
  role:          { type: String, default: 'superadmin' },
  sessionTokens: { type: [String], default: [] },
});

const Enquiry     = mongoose.models.Enquiry     || mongoose.model('Enquiry',     enquirySchema);
const Application = mongoose.models.Application || mongoose.model('Application', applicationSchema);
const Job         = mongoose.models.Job         || mongoose.model('Job',         jobSchema);
const Admin       = mongoose.models.Admin       || mongoose.model('Admin',       adminSchema);
const Product     = mongoose.models.Product     || mongoose.model('Product',     productSchema);
const Industry    = mongoose.models.Industry    || mongoose.model('Industry',    industrySchema);
const Project     = mongoose.models.Project     || mongoose.model('Project',     projectSchema);

module.exports = { Enquiry, Application, Job, Admin, Product, Industry, Project };
