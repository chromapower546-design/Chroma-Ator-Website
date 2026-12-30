/**
 * Chroma-Ator — ADMIN SERVER (MongoDB)
 * Binds to 127.0.0.1:5001 by default — never expose this port publicly.
 * Set ADMIN_HOST=0.0.0.0 to bind publicly (for example on Render, where the
 * process is detected automatically and listens on $PORT).
 *
 * Required .env:
 *   MONGODB_URI=mongodb://...        (or uses local default)
 *   ADMIN_SECRET=<32+ characters>    (required; also signs session tokens)
 *   ADMIN_PORT=5001                  (optional)
 *   ADMIN_HOST=127.0.0.1             (optional)
 *   ADMIN_SESSION_HOURS=12           (optional)
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const crypto   = require('crypto');
const express  = require('express');
const path     = require('path');
const helmet   = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoose = require('mongoose');

const connectDB = require('./db/connection');
const { Enquiry, Application, Job, Admin } = require('./db/models');
const {
  hashPassword,
  verifyPassword,
  isPasswordHash,
  validatePassword,
  hashToken,
} = require('./lib/passwords');
const {
  cleanString,
  isObjectId,
  ENQUIRY_STATUSES,
  APPLICATION_STATUSES,
  JOB_STATUSES,
} = require('./lib/validation');
const { normalizeJobForClient } = require('./lib/jobs');

const app          = express();
const IS_RENDER    = process.env.RENDER === 'true' || Boolean(process.env.RENDER_SERVICE_ID);
const ADMIN_PORT   = Number(
  (IS_RENDER && process.env.PORT) || process.env.ADMIN_PORT || 5001
);
const ADMIN_HOST   = process.env.ADMIN_HOST || (IS_RENDER ? '0.0.0.0' : '127.0.0.1');
const ADMIN_SECRET = process.env.ADMIN_SECRET;
const SESSION_HOURS = Number(process.env.ADMIN_SESSION_HOURS || 12);
const SESSION_TTL_MS = SESSION_HOURS * 60 * 60 * 1000;
let httpServer;

if (!ADMIN_SECRET || ADMIN_SECRET.length < 32 || ADMIN_SECRET === 'replace-with-a-long-random-secret') {
  console.error('[ADMIN] FATAL: ADMIN_SECRET must be a unique value of at least 32 characters.');
  console.error('[ADMIN] Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  process.exit(1);
}
if (!Number.isInteger(ADMIN_PORT) || ADMIN_PORT < 1 || ADMIN_PORT > 65535) {
  console.error('[ADMIN] FATAL: ADMIN_PORT must be a valid port number.');
  process.exit(1);
}
if (!Number.isFinite(SESSION_HOURS) || SESSION_HOURS <= 0 || SESSION_HOURS > 168) {
  console.error('[ADMIN] FATAL: ADMIN_SESSION_HOURS must be between 1 and 168.');
  process.exit(1);
}

app.disable('x-powered-by');

// ── Security headers ──────────────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      connectSrc: ["'self'"],
      fontSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      imgSrc: ["'self'", 'data:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
    },
  },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'no-referrer' },
}));

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(express.json({ limit: '64kb' }));
app.use(express.urlencoded({ extended: false, limit: '64kb' }));

function rateLimiter(options) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: 'Too many requests. Please try again later.' },
    ...options,
  });
}

app.use('/api', rateLimiter({ windowMs: 15 * 60 * 1000, limit: 300 }));
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use(express.static(path.join(__dirname, 'admin'), { dotfiles: 'deny' }));

// ── Session helpers ───────────────────────────────────────────────────────────
function createToken() {
  return `ca-admin-${Date.now()}-${crypto.randomBytes(24).toString('hex')}`;
}

function tokenIssuedAt(token) {
  const match = /^ca-admin-(\d{13})-[a-f0-9]{48}$/.exec(token);
  return match ? Number(match[1]) : 0;
}

function requestToken(req) {
  const token = req.get('x-admin-token');
  return typeof token === 'string' ? token : '';
}

function invalidSession(res, message = 'Session expired. Please sign in again.') {
  return res.status(401).json({ success: false, message });
}

async function requireAuth(req, res, next) {
  const token = requestToken(req);
  if (!token) return invalidSession(res, 'Missing session token.');

  const issuedAt = tokenIssuedAt(token);
  const age = Date.now() - issuedAt;
  if (!issuedAt || age < -60 * 1000 || age > SESSION_TTL_MS) {
    return invalidSession(res);
  }

  const admin = await Admin.findOne({ sessionTokens: hashToken(token, ADMIN_SECRET) });
  if (!admin) return invalidSession(res);

  req.admin = admin;
  req.tokenHash = hashToken(token, ADMIN_SECRET);
  next();
}

// ── Auth routes ───────────────────────────────────────────────────────────────
app.post('/api/auth/login', rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
}), async (req, res) => {
  const body = req.body || {};
  const password = typeof body.password === 'string' ? body.password : '';
  if (!password || password.length > 256) {
    return res.status(401).json({ success: false, message: 'Invalid password.' });
  }

  const admin = await Admin.findOne({}).select('+password');
  const valid = admin ? await verifyPassword(password, admin.password) : false;
  if (!valid) {
    return res.status(401).json({ success: false, message: 'Invalid password.' });
  }
  if (!isPasswordHash(admin.password)) {
    return res.status(403).json({
      success: false,
      message: 'This admin password is stored in the legacy format. Run "npm run admin:password" on the server to set a new hashed password.'
    });
  }

  const token = createToken();
  admin.sessionTokens = [hashToken(token, ADMIN_SECRET), ...admin.sessionTokens].slice(0, 5);
  await admin.save();

  res.json({ success: true, token, name: admin.name, role: admin.role });
});

app.post('/api/auth/logout', requireAuth, async (req, res) => {
  req.admin.sessionTokens = req.admin.sessionTokens.filter(t => t !== req.tokenHash);
  await req.admin.save();
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, async (req, res) => {
  res.json({
    success: true,
    user: { name: req.admin.name, email: req.admin.email, role: req.admin.role }
  });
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
  const status = ENQUIRY_STATUSES.has(req.query.status) ? req.query.status : null;
  const list = await Enquiry.find(status ? { status } : {}).sort({ createdAt: -1 });
  res.json(list);
});

app.patch('/api/admin/enquiries/:id', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid enquiry ID.' });
  }

  const body = req.body || {};
  const update = { updatedAt: new Date() };

  if (body.status !== undefined) {
    if (!ENQUIRY_STATUSES.has(body.status)) {
      return res.status(400).json({ success: false, message: 'Invalid enquiry status.' });
    }
    update.status = body.status;
  }
  if (body.adminNotes !== undefined) {
    update.adminNotes = cleanString(body.adminNotes, 5000);
  }

  const doc = await Enquiry.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: doc });
});

app.delete('/api/admin/enquiries/:id', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid enquiry ID.' });
  }
  const doc = await Enquiry.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true });
});

// ── Applications ──────────────────────────────────────────────────────────────
app.get('/api/admin/applications', requireAuth, async (req, res) => {
  const list = await Application.find().select('-resumeData').sort({ createdAt: -1 }).lean();
  res.json(list);
});

app.patch('/api/admin/applications/:id', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid application ID.' });
  }
  const status = (req.body || {}).status;
  if (!APPLICATION_STATUSES.has(status)) {
    return res.status(400).json({ success: false, message: 'Invalid application status.' });
  }

  const doc = await Application.findByIdAndUpdate(
    req.params.id, { status, updatedAt: new Date() }, { new: true }
  );
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true, data: doc });
});

app.get('/api/admin/applications/:id/resume', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid application ID.' });
  }

  const doc = await Application.findById(req.params.id)
    .select('+resumeData resumeOriginalName resumeMime hasResume');
  if (!doc || !doc.hasResume || !doc.resumeData) {
    return res.status(404).json({ success: false, message: 'No resume found.' });
  }

  const downloadName = path.basename(doc.resumeOriginalName || 'resume')
    .replace(/[\r\n"]/g, '')
    .slice(0, 200) || 'resume';

  res.attachment(downloadName);
  res.type(doc.resumeMime || 'application/octet-stream');
  res.send(Buffer.from(doc.resumeData));
});

// ── Jobs ──────────────────────────────────────────────────────────────────────
function cleanResponsibilities(value) {
  let items = [];
  if (Array.isArray(value)) items = value;
  else if (typeof value === 'string') items = value.split(/\r?\n/);
  return items
    .filter((item) => typeof item === 'string')
    .map((item) => cleanString(item, 300).replace(/^[\s\-*•–—]+/, '').trim())
    .filter(Boolean)
    .slice(0, 30);
}

function jobFields(body, { partial = false } = {}) {
  const input = body || {};
  const fields = {};

  if (!partial || input.title !== undefined) {
    const title = cleanString(input.title, 160);
    if (!title) return { error: 'Job title is required.' };
    fields.title = title;
  }
  if (!partial || input.department !== undefined) {
    fields.department = cleanString(input.department, 80);
  }
  if (!partial || input.location !== undefined) {
    fields.location = cleanString(input.location, 120);
  }
  if (!partial || input.description !== undefined) {
    fields.description = cleanString(input.description, 5000);
  }
  if (!partial || input.responsibilities !== undefined) {
    fields.responsibilities = cleanResponsibilities(input.responsibilities);
  }
  if (!partial || input.requirements !== undefined) {
    fields.requirements = cleanString(input.requirements, 5000);
  }
  if (!partial || input.salary !== undefined) {
    fields.salary = cleanString(input.salary, 80);
  }
  if (!partial || input.status !== undefined) {
    if (input.status !== undefined && !JOB_STATUSES.has(input.status)) {
      return { error: 'Invalid job status.' };
    }
    fields.status = input.status || 'open';
  }

  return { fields };
}

app.get('/api/admin/jobs', requireAuth, async (req, res) => {
  const list = await Job.find().sort({ createdAt: -1 });
  res.json(list.map(normalizeJobForClient));
});

app.post('/api/admin/jobs', requireAuth, async (req, res) => {
  const { fields, error } = jobFields(req.body);
  if (error) return res.status(400).json({ success: false, message: error });
  const doc = await Job.create(fields);
  res.status(201).json(doc);
});

app.put('/api/admin/jobs/:id', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid job ID.' });
  }
  const { fields, error } = jobFields(req.body, { partial: true });
  if (error) return res.status(400).json({ success: false, message: error });

  const doc = await Job.findByIdAndUpdate(
    req.params.id,
    { ...fields, updatedAt: new Date() },
    { new: true, runValidators: true }
  );
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json(doc);
});

app.delete('/api/admin/jobs/:id', requireAuth, async (req, res) => {
  if (!isObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid job ID.' });
  }
  const doc = await Job.findByIdAndDelete(req.params.id);
  if (!doc) return res.status(404).json({ success: false, message: 'Not found' });
  res.json({ success: true });
});

// ── Change password ───────────────────────────────────────────────────────────
app.post('/api/admin/change-password', requireAuth, async (req, res) => {
  const body = req.body || {};
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

  const admin = await Admin.findById(req.admin._id).select('+password');
  if (!admin || !(await verifyPassword(currentPassword, admin.password))) {
    return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) {
    return res.status(400).json({ success: false, message: passwordError });
  }
  if (newPassword === currentPassword) {
    return res.status(400).json({ success: false, message: 'Choose a password you have not used before.' });
  }

  admin.password = await hashPassword(newPassword);
  admin.sessionTokens = [];
  await admin.save();

  res.json({ success: true, message: 'Password changed. Please sign in again.' });
});

// ── SPA fallback and error handling ───────────────────────────────────────────
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found.' }));
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return res.status(400).json({ success: false, message: 'Invalid request.' });
  }
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({ success: false, message: 'Invalid request data.' });
  }
  console.error('[ADMIN] Request error:', err && err.message ? err.message : err);
  res.status(500).json({ success: false, message: 'Request failed.' });
});

// ── Boot ──────────────────────────────────────────────────────────────────────
function shutdown(signal) {
  console.log(`\n  [ADMIN] ${signal} received — shutting down.`);
  const done = async () => {
    try { await mongoose.disconnect(); } catch (_) { /* ignore */ }
    process.exit(0);
  };
  if (httpServer) {
    httpServer.close(done);
    setTimeout(() => process.exit(1), 15000).unref();
  } else {
    done();
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

(async () => {
  await connectDB();
  httpServer = app.listen(ADMIN_PORT, ADMIN_HOST, () => {
    const scope = ADMIN_HOST === '127.0.0.1' || ADMIN_HOST === 'localhost'
      ? 'local only'
      : `bound to ${ADMIN_HOST}`;
    const addressLine = `  http://localhost:${ADMIN_PORT}  (${scope})`;
    const boxedAddress = addressLine.length >= 46
      ? addressLine.slice(0, 46)
      : addressLine + ' '.repeat(46 - addressLine.length);
    console.log('');
    console.log('  ╔══════════════════════════════════════════════╗');
    console.log(`  ║  CHROMA-ATOR ADMIN PANEL (MongoDB)           ║`);
    console.log(`  ║${boxedAddress}║`);
    console.log('  ╚══════════════════════════════════════════════╝');
    console.log('');
  });
})();
