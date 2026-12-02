/**
 * Chroma-Ator — ADMIN SERVER (MongoDB)
 * Binds to 127.0.0.1:5001 — never expose this port publicly.
 *
 * Required .env:
 *   MONGODB_URI=mongodb://...   (or uses local default)
 *   ADMIN_SECRET=<strong-key>   (required)
 *   ADMIN_PORT=5001             (optional)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const path    = require('path');
const fs      = require('fs');

const connectDB                           = require('./db/connection');
const { Enquiry, Application, Job, Admin } = require('./db/models');

const app          = express();
const ADMIN_PORT   = Number(process.env.ADMIN_PORT  || 5001);
const ADMIN_SECRET = process.env.ADMIN_SECRET;

if (!ADMIN_SECRET) {
  console.error('[ADMIN] FATAL: ADMIN_SECRET is not set in .env — refusing to start.');
  process.exit(1);
}

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'admin')));

const uploadDir = path.join(__dirname, '..', 'uploads');
app.use('/uploads', express.static(uploadDir));

// ── Auth middleware ───────────────────────────────────────────────────────────
async function requireAuth(req, res, next) {
  const token = req.headers['x-admin-token'] || req.query.token;
  if (!token) return res.status(401).json({ success: false, message: 'Missing token' });
  if (token === ADMIN_SECRET) return next();
  const admin = await Admin.findOne({ sessionTokens: token });
  if (!admin) return res.status(403).json({ success: false, message: 'Forbidden' });
  req.admin = admin;
  next();
}

// ── Auth routes ───────────────────────────────────────────────────────────────
app.post('/api/auth/login', async (req, res) => {
  const { password } = req.body;
  const admin = await Admin.findOne({});
  if (!admin || password !== admin.password) {
    return res.status(401).json({ success: false, message: 'Invalid password' });
  }
  const token = `ca-admin-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  admin.sessionTokens = [token, ...admin.sessionTokens].slice(0, 5);
  await admin.save();
  res.json({ success: true, token, name: admin.name, role: admin.role });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  const token = req.headers['x-admin-token'] || req.query.token;
  const admin = await Admin.findOne({});
  if (admin) {
    admin.sessionTokens = admin.sessionTokens.filter(t => t !== token);
    await admin.save();
  }
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  const admin = await Admin.findOne({});
  res.json({ success: true, user: { name: admin.name, email: admin.email, role: admin.role } });
});

// ── Stats ─────────────────────────────────────────────────────────────────────
app.get('/api/admin/stats', requireAuth, async (req, res) => {
  const [totalEnquiries, pendingQuotes, totalApplications, activeJobs] = await Promise.all([
    Enquiry.countDocuments(),
    Enquiry.countDocuments({ status: 'new' }),
    Application.countDocuments(),
    Job.countDocuments({ status: 'open' })
  ]);
  res.json({ totalEnquiries, pendingQuotes, totalApplications, activeJobs });
});

// ── Enquiries ─────────────────────────────────────────────────────────────────
app.get('/api/admin/enquiries', requireAuth, async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const list = await Enquiry.find(filter).sort({ createdAt: -1 });
  res.json(list);
});

app.patch('/api/admin/enquiries/:id', requireAuth, async (req, res) => {
  const { status, adminNotes } = req.body;
  const update = { updatedAt: new Date() };
  if (status)              update.status     = status;
  if (adminNotes !== undefined) update.adminNotes = adminNotes;
  const doc = await Enquiry.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: doc });
});

app.delete('/api/admin/enquiries/:id', requireAuth, async (req, res) => {
  await Enquiry.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// ── Applications ──────────────────────────────────────────────────────────────
app.get('/api/admin/applications', requireAuth, async (req, res) => {
  const list = await Application.find().sort({ createdAt: -1 });
  res.json(list);
});

app.patch('/api/admin/applications/:id', requireAuth, async (req, res) => {
  const { status } = req.body;
  const doc = await Application.findByIdAndUpdate(
    req.params.id, { status, updatedAt: new Date() }, { new: true }
  );
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: doc });
});

app.get('/api/admin/applications/:id/resume', requireAuth, async (req, res) => {
  const doc = await Application.findById(req.params.id);
  if (!doc || !doc.resumeFilename) return res.status(404).send('No resume');
  const filePath = path.join(uploadDir, doc.resumeFilename);
  if (fs.existsSync(filePath)) res.download(filePath, doc.resumeOriginalName || doc.resumeFilename);
  else res.status(404).send('File missing on disk');
});

// ── Jobs ──────────────────────────────────────────────────────────────────────
app.get('/api/admin/jobs', requireAuth, async (req, res) => {
  const list = await Job.find().sort({ createdAt: -1 });
  res.json(list);
});

app.post('/api/admin/jobs', requireAuth, async (req, res) => {
  const doc = await Job.create({ ...req.body, status: req.body.status || 'open' });
  res.status(201).json(doc);
});

app.put('/api/admin/jobs/:id', requireAuth, async (req, res) => {
  const doc = await Job.findByIdAndUpdate(
    req.params.id, { ...req.body, updatedAt: new Date() }, { new: true }
  );
  if (!doc) return res.status(404).json({ message: 'Not found' });
  res.json(doc);
});

app.delete('/api/admin/jobs/:id', requireAuth, async (req, res) => {
  await Job.findByIdAndDelete(req.params.id);
  res.json({ success: true });
});

// ── Change password ───────────────────────────────────────────────────────────
app.post('/api/admin/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const admin = await Admin.findOne({});
  if (!admin || currentPassword !== admin.password) {
    return res.status(401).json({ success: false, message: 'Current password incorrect' });
  }
  if (!newPassword || newPassword.length < 8) {
    return res.status(400).json({ success: false, message: 'New password must be at least 8 characters' });
  }
  admin.password = newPassword;
  admin.sessionTokens = [];
  await admin.save();
  res.json({ success: true, message: 'Password changed. Please log in again.' });
});

// ── SPA fallback ──────────────────────────────────────────────────────────────
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// ── Boot ──────────────────────────────────────────────────────────────────────
(async () => {
  await connectDB();
  app.listen(ADMIN_PORT, '127.0.0.1', () => {
    console.log('');
    console.log('  ╔══════════════════════════════════════════════╗');
    console.log(`  ║  CHROMA-ATOR ADMIN PANEL (MongoDB)           ║`);
    console.log(`  ║  http://localhost:${ADMIN_PORT}  (local only)       ║`);
    console.log('  ╚══════════════════════════════════════════════╝');
    console.log('');
  });
})();
