/**
 * Mongoose models for Chroma-Ator.
 * Collections: enquiries, applications, jobs, admins
 */
const mongoose = require('mongoose');
const { Schema } = mongoose;

// ── Enquiry ──────────────────────────────────────────────────────────────────
const enquirySchema = new Schema({
  name:        { type: String, required: true },
  company:     { type: String, default: 'Not specified' },
  email:       { type: String, required: true },
  phone:       { type: String, required: true },
  city:        { type: String, default: 'Not specified' },
  product:     { type: String, default: 'General Enquiry' },
  capacity:    { type: String, default: 'Not specified' },
  fuel:        { type: String, default: 'Any gaseous fuel' },
  type:        { type: String, enum: ['quote','contact','distributor','international'], default: 'quote' },
  message:     { type: String, default: '' },
  status:      { type: String, enum: ['new','quoted','closed'], default: 'new' },
  adminNotes:  { type: String, default: '' },
  updatedAt:   { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });

// ── Application ───────────────────────────────────────────────────────────────
const applicationSchema = new Schema({
  jobId:              { type: String, default: 'general' },
  jobTitle:           { type: String, default: 'General Technical Application' },
  name:               { type: String, required: true },
  email:              { type: String, required: true },
  phone:              { type: String, required: true },
  experience:         { type: String, default: 'Not specified' },
  currentCompany:     { type: String, default: 'Not specified' },
  coverNote:          { type: String, default: '' },
  resumeFilename:     { type: String, default: null },
  resumeOriginalName: { type: String, default: null },
  status:             { type: String, enum: ['applied','reviewed','rejected'], default: 'applied' },
  updatedAt:          { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });

// ── Job ───────────────────────────────────────────────────────────────────────
const jobSchema = new Schema({
  title:        { type: String, required: true },
  department:   { type: String, default: '' },
  location:     { type: String, default: '' },
  requirements: { type: String, default: '' },
  salary:       { type: String, default: '' },
  status:       { type: String, enum: ['open','closed'], default: 'open' },
  updatedAt:    { type: Date },
}, { timestamps: { createdAt: 'createdAt', updatedAt: false } });

// ── Admin ─────────────────────────────────────────────────────────────────────
const adminSchema = new Schema({
  email:         { type: String, required: true, unique: true },
  password:      { type: String, required: true },
  name:          { type: String, default: 'Admin' },
  role:          { type: String, default: 'superadmin' },
  sessionTokens: { type: [String], default: [] },
});

const Enquiry     = mongoose.models.Enquiry     || mongoose.model('Enquiry',     enquirySchema);
const Application = mongoose.models.Application || mongoose.model('Application', applicationSchema);
const Job         = mongoose.models.Job         || mongoose.model('Job',         jobSchema);
const Admin       = mongoose.models.Admin       || mongoose.model('Admin',       adminSchema);

module.exports = { Enquiry, Application, Job, Admin };
