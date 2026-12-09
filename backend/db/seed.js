/**
 * Bootstraps the Chroma-Ator database.
 *
 *   npm run seed
 *
 * The seed is safe to run more than once and never deletes business data:
 *   - product, industry, and project content is inserted only when missing;
 *   - an admin account is created only when none exists.
 *
 * Enquiries, applications, resumes, and jobs are never modified.
 *
 * Admin credentials:
 *   ADMIN_EMAIL     optional; defaults to admin@chroma-ator.com
 *   ADMIN_PASSWORD  optional; a strong password is generated and printed once
 *                   when this is not set and no admin account exists yet.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const crypto = require('crypto');

const connectDB = require('./connection');
const { Admin } = require('./models');
const { seedContent } = require('./content-seed');
const { hashPassword, validatePassword } = require('../lib/passwords');

async function seed() {
  await connectDB();

  console.log('\n  Seeding product, industry, and project content…');
  const inserted = await seedContent({ log: true });
  const total = inserted.products + inserted.industries + inserted.projects;
  if (total === 0) {
    console.log('  ✓ Content already present — nothing was overwritten.');
  }

  const existingAdmin = await Admin.findOne({}).select('email');
  if (existingAdmin) {
    console.log(`  ✓ Admin account already exists (${existingAdmin.email}).`);
    console.log('    Use "npm run admin:password" to rotate its password.\n');
    console.log('  Seed complete. No existing records were modified.\n');
    process.exit(0);
  }

  const suppliedPassword = process.env.ADMIN_PASSWORD;
  const adminPassword = suppliedPassword || crypto.randomBytes(18).toString('base64url');
  const passwordError = validatePassword(adminPassword);
  if (passwordError) {
    console.error(`  ✗ ${passwordError}`);
    console.error('    Set a strong ADMIN_PASSWORD in .env or the environment.');
    process.exit(1);
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@chroma-ator.com').trim().toLowerCase();
  await Admin.create({
    email: adminEmail,
    password: await hashPassword(adminPassword),
    name: 'Chroma Executive',
    role: 'superadmin',
  });
  console.log(`  ✓ Admin created (${adminEmail})`);

  if (!suppliedPassword) {
    console.log('\n  ┌────────────────────────────────────────────────────┐');
    console.log('  │  ONE-TIME ADMIN PASSWORD                           │');
    console.log('  └────────────────────────────────────────────────────┘');
    console.log(`  ${adminPassword}`);
    console.log('  Store this in a password manager and change it after signing in.\n');
  }

  console.log('  Seed complete.\n');
  process.exit(0);
}

seed().catch(err => {
  console.error('  ✗ Seed failed:', err.message);
  process.exit(1);
});
