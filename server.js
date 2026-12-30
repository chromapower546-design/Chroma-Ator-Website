require('dotenv').config();

const express    = require('express');
const path       = require('path');
const multer     = require('multer');
const nodemailer = require('nodemailer');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const mongoose   = require('mongoose');

const connectDB = require('./backend/db/connection');
const { Enquiry, Application, Job, Product, Industry, Project } = require('./backend/db/models');
const { seedContent } = require('./backend/db/content-seed');
const { normalizeJobForClient } = require('./backend/lib/jobs');
const {
  ENQUIRY_TYPES,
  cleanString,
  oneLine,
  isEmail,
  isPhone,
} = require('./backend/lib/validation');

const app           = express();
const PORT          = Number(process.env.PORT || 5000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const publicDir     = path.join(__dirname, 'public');
let mailTransporter;
let httpServer;

// Resolve configurable addresses while ignoring invalid values.
function configuredEmail(...names) {
  for (const name of names) {
    const value = (process.env[name] || '').trim();
    if (!value) continue;
    if (isEmail(value)) return value.toLowerCase();
    console.warn(`  ⚠ ${name} is not a valid email address and was ignored.`);
  }
  return '';
}

function mailRecipient(names, fallback) {
  return configuredEmail(...names) || fallback;
}

const MAIL_FROM            = mailRecipient(['SMTP_FROM'], 'contact@chroma-ator.com');
const SALES_EMAIL          = mailRecipient(['SALES_EMAIL', 'NOTIFY_EMAIL'], 'sales@chroma-ator.com');
const INTERNATIONAL_EMAIL  = mailRecipient(['INTERNATIONAL_EMAIL'], 'parushi@chroma-ator.com');
const SERVICE_EMAIL        = mailRecipient(['SERVICE_EMAIL'], 'services@chroma-ator.com');
const APPLICATION_EMAIL    = mailRecipient(['APPLICATION_EMAIL'], 'parushi@chroma-ator.com');

const ENQUIRY_RECIPIENTS = Object.freeze({
  quote: SALES_EMAIL,
  contact: SALES_EMAIL,
  distributor: SALES_EMAIL,
  international: INTERNATIONAL_EMAIL,
  service: SERVICE_EMAIL,
});

function enquiryRecipient(type) {
  return ENQUIRY_RECIPIENTS[type] || SALES_EMAIL;
}

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  console.error('  ✗ PORT must be a valid port number.');
  process.exit(1);
}

app.disable('x-powered-by');

// Trust proxy only when explicitly configured (needed for correct rate-limit
// client IPs behind Nginx, Caddy, or a hosting platform load balancer).
if (process.env.TRUST_PROXY && process.env.TRUST_PROXY !== '0' && process.env.TRUST_PROXY !== 'false') {
  const trustProxy = process.env.TRUST_PROXY === 'true' ? 1 : Number(process.env.TRUST_PROXY);
  if (Number.isInteger(trustProxy) && trustProxy > 0) app.set('trust proxy', trustProxy);
}

// ── Security headers ─────────────────────────────────────────────────────────
const cspDirectives = {
  defaultSrc: ["'self'"],
  baseUri: ["'self'"],
  formAction: ["'self'"],
  frameAncestors: ["'none'"],
  frameSrc: ["'self'", 'https://www.google.com', 'https://maps.google.com'],
  fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
  imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
  objectSrc: ["'none'"],
  scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", 'https://cdn.tailwindcss.com'],
  styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  connectSrc: ["'self'"],
  workerSrc: ["'self'", 'blob:'],
  manifestSrc: ["'self'"],
};
if (IS_PRODUCTION) cspDirectives.upgradeInsecureRequests = [];

app.use(helmet({
  contentSecurityPolicy: { useDefaults: false, directives: cspDirectives },
  crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

// ── Request parsing and rate limits ──────────────────────────────────────────
app.use(express.json({ limit: '256kb' }));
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
app.use(
  ['/api/enquiries', '/api/applications'],
  rateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skip: (req) => (req.originalUrl || '').split('?')[0] === '/api/applications/status',
  })
);

app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

// ── Mail ─────────────────────────────────────────────────────────────────────
function getMailTransporter() {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host) throw new Error('SMTP_HOST is not configured.');
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid SMTP_PORT.');
  if (Boolean(user) !== Boolean(pass)) throw new Error('SMTP_USER and SMTP_PASS must both be set or both omitted.');
  if (!mailTransporter) {
    mailTransporter = nodemailer.createTransport({
      host, port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE.toLowerCase() === 'true' : port === 465,
      ...(user && pass ? { auth: { user, pass } } : {})
    });
  }
  return mailTransporter;
}

async function sendNotification({ id, to, subject, replyTo, text, attachments = [] }) {
  try {
    const transporter = getMailTransporter();
    await transporter.sendMail({
      from: MAIL_FROM,
      to: to || SALES_EMAIL,
      replyTo,
      subject: oneLine(subject, 200),
      text,
      attachments
    });
    return true;
  } catch (err) {
    console.error(`Email notification failed for ${id}:`, err.message);
    return false;
  }
}

// ── File uploads ─────────────────────────────────────────────────────────────
// Resumes are held in memory only and stored in MongoDB with the application.
const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);

function safeOriginalName(name) {
  return path.basename(String(name || 'resume'))
    .replace(/[\r\n"]/g, '')
    .slice(0, 200) || 'resume';
}

function detectResumeType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 4) return null;

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') {
    return { extension: '.pdf', mime: 'application/pdf' };
  }

  // DOCX / OOXML: ZIP archive (PK\x03\x04, PK\x05\x06, PK\x07\x08)
  if (
    buffer[0] === 0x50 && buffer[1] === 0x4b &&
    ((buffer[2] === 0x03 && buffer[3] === 0x04) ||
      (buffer[2] === 0x05 && buffer[3] === 0x06) ||
      (buffer[2] === 0x07 && buffer[3] === 0x08))
  ) {
    return {
      extension: '.docx',
      mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    };
  }

  // Legacy DOC: OLE2 compound document
  if (
    buffer.length >= 8 &&
    buffer[0] === 0xd0 && buffer[1] === 0xcf && buffer[2] === 0x11 && buffer[3] === 0xe0 &&
    buffer[4] === 0xa1 && buffer[5] === 0xb1 && buffer[6] === 0x1a && buffer[7] === 0xe1
  ) {
    return { extension: '.doc', mime: 'application/msword' };
  }

  return null;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 20, parts: 25 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_RESUME_EXTENSIONS.has(ext)) {
      const err = new Error('Only PDF, DOC, or DOCX files are allowed.');
      err.status = 400;
      err.code = 'INVALID_FILE_TYPE';
      return cb(err);
    }
    cb(null, true);
  }
});

app.use(express.static(publicDir, { dotfiles: 'deny' }));

// ── Product, industry, and project content (MongoDB) ────────────────────────
const CONTENT_PROJECTION = '-_id -__v -order -createdAt -updatedAt';

async function listContent(Model, sort) {
  return Model.find().sort(sort).select(CONTENT_PROJECTION).lean();
}

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.get('/api/products', async (req, res) => {
  try {
    const data = await listContent(Product, { order: 1, name: 1 });
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    console.error('Failed to fetch products:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch products.' });
  }
});

app.get('/api/products/:slug', async (req, res) => {
  try {
    const slug = cleanString(req.params.slug, 120);
    const data = await Product.findOne({ slug }).select(CONTENT_PROJECTION).lean();
    if (!data) return res.status(404).json({ success: false, message: 'Product not found' });
    res.json({ success: true, data });
  } catch (err) {
    console.error('Failed to fetch product:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch product.' });
  }
});

app.get('/api/industries', async (req, res) => {
  try {
    const data = await listContent(Industry, { order: 1, title: 1 });
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    console.error('Failed to fetch industries:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch industries.' });
  }
});

app.get('/api/projects', async (req, res) => {
  try {
    const records = await listContent(Project, { order: 1, year: -1 });
    const data = records.map(({ key, ...rest }) => ({ id: key, ...rest }));
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    console.error('Failed to fetch projects:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch projects.' });
  }
});

// ── Enquiries ────────────────────────────────────────────────────────────────
app.post('/api/enquiries', async (req, res) => {
  try {
    const body = req.body || {};
    const type = ENQUIRY_TYPES.has(body.type) ? body.type : 'quote';
    const name     = cleanString(body.name, 120);
    const company  = cleanString(body.company, 160) || 'Not specified';
    const email    = cleanString(body.email, 254).toLowerCase();
    const phone    = cleanString(body.phone, 30);
    const city     = cleanString(body.city, 120) || 'Not specified';
    const product  = cleanString(body.product, 160) || 'General Enquiry';
    const capacity = cleanString(body.capacity, 120) || 'Not specified';
    const fuel     = cleanString(body.fuel, 120) || 'Any gaseous fuel';
    const message  = cleanString(body.message, 5000);

    if (!name || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Name, email and phone are required.' });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!isPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Enter a valid phone number.' });
    }

    const doc = await Enquiry.create({
      name, email, phone, company, city, product, capacity, fuel,
      type, message, status: 'new'
    });

    const typeLabel = { contact:'contact enquiry', distributor:'distributor enquiry', international:'international enquiry', service:'service request' }[type] || 'sales request';
    const recipient = enquiryRecipient(type);
    const notificationSent = await sendNotification({
      id: doc._id.toString(),
      to: recipient,
      subject: `New ${typeLabel} [${doc._id}]`,
      replyTo: email,
      text: [
        `Type: ${type}`, `Ref: ${doc._id}`,
        `Name: ${name}`, `Company: ${company}`, `Email: ${email}`, `Phone: ${phone}`,
        `City: ${city}`, `Product: ${product}`, `Capacity: ${capacity}`, `Fuel: ${fuel}`,
        '', 'Message:', message || '(none)'
      ].join('\n')
    });

    res.status(201).json({
      success: true,
      message: 'Your enquiry has been received. Our team will contact you shortly.',
      enquiryId: doc._id, notificationSent, contactEmail: recipient
    });
  } catch (err) {
    console.error('Enquiry submission failed:', err.message);
    res.status(500).json({ success: false, message: 'Failed to record enquiry.' });
  }
});

// ── Jobs ─────────────────────────────────────────────────────────────────────
app.get('/api/jobs', async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'open' }).sort({ createdAt: -1 });
    const normalized = jobs.map(normalizeJobForClient);
    res.json({ success: true, count: normalized.length, data: normalized });
  } catch (err) {
    console.error('Failed to fetch jobs:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch jobs.' });
  }
});

// ── Applications ──────────────────────────────────────────────────────────────
app.post('/api/applications/status', async (req, res) => {
  try {
    const body = req.body || {};
    const jobId = cleanString(body.jobId, 64) || 'general';
    const email = cleanString(body.email, 254).toLowerCase();
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    const existing = await Application.exists({ jobId, email });
    res.json({ success: true, applied: Boolean(existing) });
  } catch (err) {
    console.error('Application status check failed:', err.message);
    res.status(500).json({ success: false, message: 'Failed to check application status.' });
  }
});

app.post('/api/applications', upload.single('resume'), async (req, res) => {
  try {
    const body           = req.body || {};
    const jobId          = cleanString(body.jobId, 64) || 'general';
    const jobTitle       = cleanString(body.jobTitle, 160) || 'General Technical Application';
    const fullName       = cleanString(body.fullName, 120);
    const email          = cleanString(body.email, 254).toLowerCase();
    const phone          = cleanString(body.phone, 30);
    const experience     = cleanString(body.experience, 120) || 'Not specified';
    const currentCompany = cleanString(body.currentCompany, 160) || 'Not specified';
    const coverNote      = cleanString(body.coverNote, 5000);

    const resumeType = req.file ? detectResumeType(req.file.buffer) : null;
    if (req.file && !resumeType) {
      return res.status(400).json({ success: false, message: 'Resume must be a valid PDF, DOC, or DOCX file.' });
    }
    if (req.file) {
      const declaredExtension = path.extname(req.file.originalname || '').toLowerCase();
      if (declaredExtension !== resumeType.extension) {
        return res.status(400).json({
          success: false,
          message: 'The resume file contents do not match its file extension.'
        });
      }
    }

    if (!fullName || !email || !phone) {
      return res.status(400).json({ success: false, message: 'Full name, email and phone are required.' });
    }
    if (!isEmail(email)) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!isPhone(phone)) {
      return res.status(400).json({ success: false, message: 'Enter a valid phone number.' });
    }

    const existingApplication = await Application.findOne({ jobId, email }).select('_id').lean();
    if (existingApplication) {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_APPLIED',
        message: 'You have already applied for this job with this email address.'
      });
    }

    const originalName = req.file ? safeOriginalName(req.file.originalname) : null;
    const doc = await Application.create({
      jobId, jobTitle,
      name: fullName, email, phone, experience, currentCompany, coverNote,
      hasResume: Boolean(req.file),
      resumeOriginalName: originalName,
      resumeMime: resumeType ? resumeType.mime : null,
      resumeSize: req.file ? req.file.size : 0,
      resumeData: req.file ? req.file.buffer : undefined,
      status: 'applied'
    });

    const resumeSizeKb = req.file ? Math.max(1, Math.round(req.file.size / 1024)) : 0;
    const attachmentSummary = req.file
      ? `${originalName || 'resume'} (${resumeSizeKb} KB, ${resumeType.mime})`
      : 'Not attached';

    const notificationSent = await sendNotification({
      id: doc._id.toString(),
      to: APPLICATION_EMAIL,
      subject: `New job application: ${jobTitle} — ${fullName} [${doc._id}]`,
      replyTo: email,
      text: [
        `Ref: ${doc._id}`,
        `Position: ${jobTitle}`,
        '',
        'Applicant details:',
        `Name: ${fullName}`,
        `Email: ${email}`,
        `Phone: ${phone}`,
        `Experience: ${experience}`,
        `Current company: ${currentCompany}`,
        '',
        'Resume attachment:',
        attachmentSummary,
        '',
        'Cover note:',
        coverNote || '(none)'
      ].join('\n'),
      attachments: req.file
        ? [{ filename: originalName || 'resume', content: req.file.buffer, contentType: resumeType.mime }]
        : []
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      applicationId: doc._id, notificationSent, contactEmail: APPLICATION_EMAIL
    });
  } catch (err) {
    console.error('Application submission failed:', err.message);
    res.status(500).json({ success: false, message: 'Failed to submit application.' });
  }
});

// ── 404, SPA fallback, and error handling ────────────────────────────────────
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found.' }));
app.get('/{*path}', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err && err.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({ success: false, message: err.message });
  }
  if (err instanceof multer.MulterError) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Resume upload must be 5 MB or smaller.'
      : 'Invalid resume upload.';
    return res.status(400).json({ success: false, message });
  }
  if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
    return res.status(400).json({ success: false, message: 'Invalid request body.' });
  }
  if (err && (err.name === 'ValidationError' || err.name === 'CastError')) {
    return res.status(400).json({ success: false, message: 'Invalid request data.' });
  }

  console.error('Unhandled request error:', err && err.message ? err.message : err);
  res.status(500).json({ success: false, message: 'Request failed.' });
});

// ── Boot ──────────────────────────────────────────────────────────────────────
function shutdown(signal) {
  console.log(`\n  ${signal} received — shutting down.`);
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
  await seedContent();

  httpServer = app.listen(PORT, () => {
    console.log('\n  ╔══════════════════════════════════════════════╗');
    console.log(`  ║  CHROMA-ATOR PUBLIC WEBSITE                  ║`);
    console.log(`  ║  http://localhost:${PORT}                       ║`);
    console.log('  ║  Admin panel: npm run start:admin (port 5001)║');
    console.log('  ╚══════════════════════════════════════════════╝\n');
    console.log(`  Mail from: ${MAIL_FROM}`);
    console.log(`  Routing: sales=${SALES_EMAIL} | international=${INTERNATIONAL_EMAIL} | service=${SERVICE_EMAIL} | applications=${APPLICATION_EMAIL}\n`);
  });
})();
