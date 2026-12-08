/**
 * One-time seed: imports data/db.json (or data/db.example.json) into MongoDB.
 *
 * Run once:  npm run seed
 *
 * Admin credentials:
 *   ADMIN_EMAIL     optional; defaults to admin@chroma-ator.com
 *   ADMIN_PASSWORD  optional; a strong password is generated and printed once
 *                   when this is not set.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const crypto = require('crypto');
const fs     = require('fs');
const path   = require('path');

const connectDB = require('./connection');
const { Enquiry, Application, Job, Admin } = require('./models');
const { hashPassword, validatePassword } = require('../lib/passwords');

const LOCAL_FILE   = path.join(__dirname, '../../data/db.json');
const EXAMPLE_FILE = path.join(__dirname, '../../data/db.example.json');

function readSource() {
  const file = fs.existsSync(LOCAL_FILE) ? LOCAL_FILE : EXAMPLE_FILE;
  if (!fs.existsSync(file)) {
    return { file: null, data: { jobs: [], enquiries: [], applications: [] } };
  }
  try {
    return { file, data: JSON.parse(fs.readFileSync(file, 'utf-8')) };
  } catch (err) {
    console.error(`Could not parse ${file}; seeding empty collections only.`);
    return { file: null, data: { jobs: [], enquiries: [], applications: [] } };
  }
}

async function seed() {
  await connectDB();

  const { file, data: source } = readSource();
  if (file) console.log(`  Reading seed data from ${path.basename(file)}`);

  // Admin — never reuse a password from the seed file.
  const suppliedPassword = process.env.ADMIN_PASSWORD;
  const adminPassword = suppliedPassword || crypto.randomBytes(18).toString('base64url');
  const passwordError = validatePassword(adminPassword);
  if (passwordError) {
    console.error(`  ✗ ${passwordError}`);
    console.error('    Set a strong ADMIN_PASSWORD in .env or the environment.');
    process.exit(1);
  }

  const adminEmail = (process.env.ADMIN_EMAIL || (source.admin && source.admin.email) || 'admin@chroma-ator.com')
    .trim()
    .toLowerCase();

  await Admin.deleteMany({});
  await Admin.create({
    email: adminEmail,
    password: await hashPassword(adminPassword),
    name: (source.admin && source.admin.name) || 'Chroma Executive',
    role: 'superadmin',
  });
  console.log(`  ✓ Admin seeded (${adminEmail})`);
  if (!suppliedPassword) {
    console.log('\n  ┌────────────────────────────────────────────────────┐');
    console.log('  │  ONE-TIME ADMIN PASSWORD                           │');
    console.log('  └────────────────────────────────────────────────────┘');
    console.log(`  ${adminPassword}`);
    console.log('  Store this in a password manager and change it after signing in.\n');
  }

  // Enquiries
  if (Array.isArray(source.enquiries) && source.enquiries.length) {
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
  if (Array.isArray(source.applications) && source.applications.length) {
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
  if (Array.isArray(source.jobs) && source.jobs.length) {
    await Job.deleteMany({});
    await Job.insertMany(source.jobs.map(j => ({
      title: j.title, department: j.department || '', location: j.location || '',
      requirements: j.requirements || '', salary: j.salary || '', status: j.status || 'open',
      createdAt: new Date(j.createdAt || Date.now())
    })));
    console.log(`  ✓ ${source.jobs.length} jobs seeded`);
  }

  console.log('\n  Seed complete. You can now start the servers.\n');
  process.exit(0);
}

seed().catch(err => { console.error(err); process.exit(1); });
