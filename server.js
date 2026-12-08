require('dotenv').config();

const crypto     = require('crypto');
const express    = require('express');
const path       = require('path');
const multer     = require('multer');
const fs         = require('fs');
const nodemailer = require('nodemailer');
const helmet     = require('helmet');
const rateLimit  = require('express-rate-limit');
const mongoose   = require('mongoose');

const connectDB = require('./backend/db/connection');
const { Enquiry, Application, Job } = require('./backend/db/models');
const { PRODUCTS, INDUSTRIES, PROJECTS } = require('./products-data');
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
const uploadDir     = path.join(__dirname, 'uploads');
let mailTransporter;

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
const APPLICATION_EMAIL    = mailRecipient(['APPLICATION_EMAIL'], SALES_EMAIL);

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
  rateLimiter({ windowMs: 15 * 60 * 1000, limit: 10 })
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
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true, mode: 0o700 });
}

const ALLOWED_RESUME_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);

function safeOriginalName(name) {
  return path.basename(String(name || 'resume'))
    .replace(/[\r\n"]/g, '')
    .slice(0, 200) || 'resume';
}

function removeUploadedFile(file) {
  if (!file || !file.path) return;
  fs.unlink(file.path, () => {});
}

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase();
      cb(null, `${crypto.randomUUID()}${ext}`);
    }
  }),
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

// ── Products (static data) ───────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  });
});

app.get('/api/products', (req, res) => res.json({ success: true, count: PRODUCTS.length, data: PRODUCTS }));
app.get('/api/products/:slug', (req, res) => {
  const prod = PRODUCTS.find(p => p.slug === req.params.slug);
  if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: prod });
});
app.get('/api/industries', (req, res) => res.json({ success: true, data: INDUSTRIES }));
app.get('/api/projects',   (req, res) => res.json({ success: true, data: PROJECTS }));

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
    res.json({ success: true, count: jobs.length, data: jobs });
  } catch (err) {
    console.error('Failed to fetch jobs:', err.message);
    res.status(500).json({ success: false, message: 'Failed to fetch jobs.' });
  }
});

// ── Applications ──────────────────────────────────────────────────────────────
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

    if (!fullName || !email || !phone) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: 'Full name, email and phone are required.' });
    }
    if (!isEmail(email)) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (!isPhone(phone)) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: 'Enter a valid phone number.' });
    }

    const originalName = req.file ? safeOriginalName(req.file.originalname) : null;
    const doc = await Application.create({
      jobId, jobTitle,
      name: fullName, email, phone, experience, currentCompany, coverNote,
      resumeFilename: req.file ? req.file.filename : null,
      resumeOriginalName: originalName,
      status: 'applied'
    });

    const notificationSent = await sendNotification({
      id: doc._id.toString(),
      to: APPLICATION_EMAIL,
      subject: `New job application: ${jobTitle} [${doc._id}]`,
      replyTo: email,
      text: [
        `Ref: ${doc._id}`, `Position: ${jobTitle}`,
        `Name: ${fullName}`, `Email: ${email}`, `Phone: ${phone}`,
        `Experience: ${experience}`, `Current company: ${currentCompany}`,
        '', 'Cover note:', coverNote || '(none)',
        `Resume: ${originalName || 'Not attached'}`
      ].join('\n'),
      attachments: req.file ? [{ filename: originalName || 'resume', path: req.file.path }] : []
    });

    res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      applicationId: doc._id, notificationSent, contactEmail: APPLICATION_EMAIL
    });
  } catch (err) {
    removeUploadedFile(req.file);
    console.error('Application submission failed:', err.message);
    res.status(500).json({ success: false, message: 'Failed to submit application.' });
  }
});

// ── 404, SPA fallback, and error handling ────────────────────────────────────
app.use('/api', (req, res) => res.status(404).json({ success: false, message: 'API endpoint not found.' }));
app.get('/{*path}', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));

app.use((err, req, res, next) => {
  removeUploadedFile(req.file);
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
(async () => {
  await connectDB();
  app.listen(PORT, () => {
    console.log('\n  ╔══════════════════════════════════════════════╗');
    console.log(`  ║  CHROMA-ATOR PUBLIC WEBSITE                  ║`);
    console.log(`  ║  http://localhost:${PORT}                       ║`);
    console.log('  ║  Admin panel: npm run start:admin (port 5001)║');
    console.log('  ╚══════════════════════════════════════════════╝\n');
    console.log(`  Mail from: ${MAIL_FROM}`);
    console.log(`  Routing: sales=${SALES_EMAIL} | international=${INTERNATIONAL_EMAIL} | service=${SERVICE_EMAIL} | applications=${APPLICATION_EMAIL}\n`);
  });
})();
