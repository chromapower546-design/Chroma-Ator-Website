/**
 * Rotate the admin password without touching enquiries, applications, or jobs.
 *
 * Usage:
 *   npm run admin:password
 *   ADMIN_PASSWORD="your-new-password" npm run admin:password
 *
 * If ADMIN_PASSWORD is omitted, a strong password is generated and printed
 * once. All existing admin sessions are invalidated.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const crypto = require('crypto');

const connectDB = require('./connection');
const { Admin } = require('./models');
const { hashPassword, validatePassword } = require('../lib/passwords');

async function rotate() {
  const supplied = process.env.ADMIN_PASSWORD;
  const password = supplied || crypto.randomBytes(18).toString('base64url');
  const error = validatePassword(password);
  if (error) {
    console.error(`[ADMIN] ${error}`);
    process.exit(1);
  }

  await connectDB();

  let admin = await Admin.findOne({});
  if (!admin) {
    admin = new Admin({
      email: (process.env.ADMIN_EMAIL || 'admin@chroma-ator.com').trim().toLowerCase(),
      name: 'Chroma Executive',
      role: 'superadmin',
    });
  }

  admin.password = await hashPassword(password);
  admin.sessionTokens = [];
  await admin.save();

  console.log(`\n  ✓ Admin password updated for ${admin.email}`);
  console.log('  ✓ All existing admin sessions were invalidated.');
  if (!supplied) {
    console.log('\n  One-time password:');
    console.log(`  ${password}\n`);
  }
  process.exit(0);
}

rotate().catch(err => {
  console.error('[ADMIN] Password rotation failed:', err.message);
  process.exit(1);
});
