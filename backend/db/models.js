/**
 * Mongoose models for Chroma-Ator.
 * Collections: enquiries, applications, jobs, admins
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
  resumeFilename:     { type: String, default: null, maxlength: 255 },
  resumeOriginalName: { type: String, default: null, maxlength: 255 },
  status:             { type: String, enum: ['applied','reviewed','rejected'], default: 'applied' },
  updatedAt:          { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });

// ── Job ───────────────────────────────────────────────────────────────────────
const jobSchema = new Schema({
  title:        { type: String, required: true, trim: true, maxlength: 160 },
  department:   { type: String, default: '', trim: true, maxlength: 80 },
  location:     { type: String, default: '', trim: true, maxlength: 120 },
  requirements: { type: String, default: '', maxlength: 5000 },
  salary:       { type: String, default: '', trim: true, maxlength: 80 },
  status:       { type: String, enum: ['open','closed'], default: 'open' },
  updatedAt:    { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });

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

module.exports = { Enquiry, Application, Job, Admin };
