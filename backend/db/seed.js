/**
 * One-time seed: migrates data/db.json → MongoDB.
 * Run once:  node backend/db/seed.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const connectDB = require('./connection');
const { Enquiry, Application, Job, Admin } = require('./models');
const fs   = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, '../../data/db.json');

async function seed() {
  await connectDB();

  let source = { enquiries: [], applications: [], jobs: [], admin: null };
  if (fs.existsSync(DB_FILE)) {
    try { source = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')); }
    catch (e) { console.warn('Could not parse db.json, seeding defaults only.'); }
  }

  // Admin
  const adminData = source.admin || { email: 'admin@chroma-ator.com', password: 'chroma2026!', name: 'Chroma Executive', role: 'superadmin' };
  await Admin.deleteMany({});
  await Admin.create(adminData);
  console.log('  ✓ Admin seeded');

  // Enquiries
  if (source.enquiries && source.enquiries.length) {
    await Enquiry.deleteMany({});
    await Enquiry.insertMany(source.enquiries.map(e => ({
      name: e.name, company: e.company, email: e.email, phone: e.phone,
      city: e.city, product: e.product, capacity: e.capacity, fuel: e.fuel,
      type: e.type || 'quote', message: e.message || '', status: e.status || 'new',
      adminNotes: e.adminNotes || '', createdAt: new Date(e.createdAt || Date.now())
    })));
    console.log(`  ✓ ${source.enquiries.length} enquiries seeded`);
  }

  // Applications
  if (source.applications && source.applications.length) {
    await Application.deleteMany({});
    await Application.insertMany(source.applications.map(a => ({
      jobId: a.jobId, jobTitle: a.jobTitle, name: a.name, email: a.email,
      phone: a.phone, experience: a.experience, currentCompany: a.currentCompany,
      coverNote: a.coverNote || '', resumeFilename: a.resumeFilename || null,
      resumeOriginalName: a.resumeOriginalName || null, status: a.status || 'applied',
      createdAt: new Date(a.createdAt || Date.now())
    })));
    console.log(`  ✓ ${source.applications.length} applications seeded`);
  }

  // Jobs
  if (source.jobs && source.jobs.length) {
    await Job.deleteMany({});
    await Job.insertMany(source.jobs.map(j => ({
      title: j.title, department: j.department || '', location: j.location || '',
      requirements: j.requirements || '', status: j.status || 'open',
      createdAt: new Date(j.createdAt || Date.now())
    })));
    console.log(`  ✓ ${source.jobs.length} jobs seeded`);
  }

  console.log('\n  Seed complete. You can now start the servers.\n');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
